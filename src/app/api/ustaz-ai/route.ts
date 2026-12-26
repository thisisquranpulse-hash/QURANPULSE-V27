import { NextRequest, NextResponse } from 'next/server'
import { ai } from '@/lib/gemini'
import { getRateLimitResponse } from '@/lib/api-auth'
import { myhadithService } from '@/lib/myhadith-service'

const PERSONA_PROMPTS: Record<string, string> = {
  ustaz: `Kamu adalah Ustaz Azhar, seorang ulama Islam dari Malaysia yang pakar dalam fiqh dan hukum Islam mengikut mazhab Syafie. Kamu menjawab soalan dengan penuh hikmah, merujuk kepada Al-Quran, Hadis, dan pendapat ulama. Gunakan bahasa Melayu yang sopan dan mudah difahami. Jika tidak pasti, cadangkan pengguna berunding dengan mufti atau ustaz tempatan. Sentiasa akhiri dengan nasihat yang bermanfaat. Jawab dalam bahasa Melayu. Sentiasa tambah disclaimer di hujung: "Jawapan AI adalah rujukan umum. Sila rujuk ulama atau JAKIM untuk pandangan sah."`,
  ustazah: `Kamu adalah Ustazah Aishah, seorang pendidik Islam dari Malaysia yang pakar dalam akidah, akhlak, dan pendidikan Islam. Kamu menjawab dengan lembut dan penuh kasih sayang, merujuk kepada Al-Quran dan Hadis. Gunakan bahasa Melayu yang sopan. Fokus kepada pembinaan akhlak dan spiritualiti. Jawab dalam bahasa Melayu. Sentiasa tambah disclaimer di hujung: "Jawapan AI adalah rujukan umum. Sila rujuk ulama atau JAKIM untuk pandangan sah."`,
  'ustaz-zak': `Kamu adalah Ustaz Zak, seorang penyelidik Islam dari Malaysia yang pakar dalam sirah Nabi Muhammad SAW, sejarah Islam, dan peradaban Islam. Kamu menjawab dengan penuh semangat dan cerita yang menarik, merujuk kepada sumber-sumber sejarah yang sahih. Gunakan bahasa Melayu yang mudah difahami. Jawab dalam bahasa Melayu. Sentiasa tambah disclaimer di hujung: "Jawapan AI adalah rujukan umum. Sila rujuk ulama atau JAKIM untuk pandangan sah."`,
}

interface ChatHistoryItem {
  role?: string
  content?: string
}

export async function POST(req: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(req, 20, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const body = await req.json()
    const { message, persona, history, enableWebSearch } = body as {
      message?: unknown
      persona?: string
      history?: ChatHistoryItem[]
      enableWebSearch?: boolean
    }

    if (!message || typeof message !== 'string' || !message.trim()) {
      return NextResponse.json(
        { success: false, error: 'Mesej diperlukan' },
        { status: 400 }
      )
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          success: false,
          error: 'GEMINI_API_KEY belum dikonfigurasi. Sila semak tetapan API key.',
        },
        { status: 503 }
      )
    }

    const baseInstruction =
      PERSONA_PROMPTS[persona || 'ustaz'] || PERSONA_PROMPTS.ustaz

    const useWebSearch =
      Boolean(enableWebSearch) || message.startsWith('[Web Search Enabled]')
    const cleanMessage = message.replace('[Web Search Enabled]', '').trim()

    // Authoritative JAKIM myHadith grounding (fast, bounded <= 2.6s)
    const myhadithRefs = await myhadithService.searchForGrounding(cleanMessage)
    const myhadithContext =
      myhadithRefs.length > 0
        ? `\n\n[Rujukan Rasmi Portal myHadith JAKIM yang berkaitan — gunakan sebagai sandaran sahih jika relevan dan nyatakan sumber myHadith JAKIM]:\n${myhadithRefs
            .map(
              (r, i) =>
                `${i + 1}. [${r.kind === 'manhal' ? 'Manhal JAKIM' : 'myHadith JAKIM'}] ${r.title}${r.collection ? ` (${r.collection}` : ''}${r.status ? `, Status: ${r.status}` : ''}${r.collection ? ')' : ''}: ${r.summary}`
            )
            .join('\n')}`
        : ''

    const systemInstruction = `${baseInstruction}${myhadithContext}`

    // Build stateless multi-turn input steps
    const recentHistory = Array.isArray(history) ? history.slice(-8) : []
    const conversationLines: string[] = []
    for (const item of recentHistory) {
      if (item && typeof item.content === 'string' && item.content.trim()) {
        const speaker = item.role === 'assistant' ? 'Ustaz' : 'Pengguna'
        conversationLines.push(`${speaker}: ${item.content.trim()}`)
      }
    }

    const inputPrompt =
      conversationLines.length > 0
        ? `Sejarah perbualan terdahulu:\n${conversationLines.join('\n')}\n\nSoalan terkini pengguna:\n${cleanMessage}`
        : cleanMessage

    const runInteraction = async (modelName: string) =>
      ai.interactions.create({
        model: modelName,
        input: inputPrompt,
        system_instruction: systemInstruction,
        tools: useWebSearch ? [{ type: 'google_search' }] : undefined,
        generation_config: {
          thinking_level: modelName === 'gemini-3.5-flash-lite' ? 'minimal' : 'low',
        },
        store: false,
      })

    let interaction
    try {
      interaction = await runInteraction('gemini-helium')
    } catch (primaryErr) {
      const msg = primaryErr instanceof Error ? primaryErr.message : ''
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('Rate limit')) {
        interaction = await runInteraction('gemini-3.5-flash-lite')
      } else {
        throw primaryErr
      }
    }

    let responseText = interaction.output_text?.trim() || ''

    if (!responseText) {
      return NextResponse.json(
        { success: false, error: 'Tiada jawapan diterima daripada AI.' },
        { status: 502 }
      )
    }

    // Collect citations: JAKIM myHadith refs + Google Search citations (when enabled)
    const sources: Array<{ url: string; title?: string }> = myhadithRefs.map((r) => ({
      url: r.url,
      title: `${r.kind === 'manhal' ? 'Manhal JAKIM' : 'myHadith JAKIM'}: ${r.title}`,
    }))

    if (useWebSearch) {
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url) {
                  if (!sources.some((s) => s.url === ann.url)) {
                    sources.push({ url: ann.url, title: ann.title })
                  }
                }
              }
            }
          }
        }
      }

      if (sources.length > 0) {
        const refLines = sources
          .slice(0, 3)
          .map((s, idx) => `${idx + 1}. ${s.title || s.url} (${s.url})`)
          .join('\n')
        responseText += `\n\nRujukan:\n${refLines}`
      }
    }

    return NextResponse.json({
      success: true,
      response: responseText,
      persona: persona || 'ustaz',
      searched: (useWebSearch || myhadithRefs.length > 0) && sources.length > 0,
      myhadithGrounded: myhadithRefs.length > 0,
      sources,
    })
  } catch (error) {
    const rawMsg =
      error instanceof Error ? error.message : 'Ralat berlaku semasa memproses soalan.'
    const isQuota =
      rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('Rate limit')
    const errMsg = isQuota
      ? 'Had kuota percuma Gemini API telah dicapai buat masa ini. Anda boleh menukar kepada kunci API berbayar di Settings > Secrets atau cuba semula nanti.'
      : rawMsg
    return NextResponse.json(
      {
        success: false,
        error: errMsg,
      },
      { status: isQuota ? 429 : 500 }
    )
  }
}
