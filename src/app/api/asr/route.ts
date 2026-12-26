import { NextRequest, NextResponse } from 'next/server'
import { audioAi } from '@/lib/gemini'
import { getRateLimitResponse } from '@/lib/api-auth'

export async function POST(req: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(req, 20, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { audioBase64, mimeType } = (await req.json()) as {
      audioBase64?: unknown
      mimeType?: string
    }

    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Audio base64 diperlukan' },
        { status: 400 }
      )
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { success: false, error: 'GEMINI_API_KEY belum dikonfigurasi' },
        { status: 503 }
      )
    }

    const cleanBase64 = audioBase64.includes(',')
      ? audioBase64.split(',')[1]
      : audioBase64

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: cleanBase64,
          mime_type: mimeType || 'audio/webm',
        },
        {
          type: 'text',
          text: 'Transcribe this audio accurately in Bahasa Melayu or Arabic as spoken.',
        },
      ],
      store: false,
    })

    return NextResponse.json({
      success: true,
      text: interaction.output_text?.trim() || '',
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Gagal menranskrip audio',
      },
      { status: 500 }
    )
  }
}
