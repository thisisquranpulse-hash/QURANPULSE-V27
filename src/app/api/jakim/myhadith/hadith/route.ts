import { NextRequest, NextResponse } from 'next/server'
import { myhadithService } from '@/lib/myhadith-service'

export const dynamic = 'force-dynamic'

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
}

// GET /api/jakim/myhadith/hadith?id=1125
export async function GET(request: NextRequest) {
  try {
    const idParam = request.nextUrl.searchParams.get('id')
    if (!idParam) {
      return NextResponse.json({ success: false, error: 'Parameter id diperlukan' }, { status: 400 })
    }

    const id = parseInt(idParam, 10)
    if (isNaN(id) || id < 1 || id > 999999) {
      return NextResponse.json({ success: false, error: 'ID hadis tidak sah' }, { status: 400 })
    }

    const detail = await myhadithService.getHadithDetail(id)
    if (!detail) {
      return NextResponse.json({ success: false, error: 'Hadis tidak ditemui di portal myHadith' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: detail }, { headers: CACHE_HEADERS })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memuatkan butiran hadis'
    return NextResponse.json({ success: false, error: message }, { status: 500 })
  }
}
