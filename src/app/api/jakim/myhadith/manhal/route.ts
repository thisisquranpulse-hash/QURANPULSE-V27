import { NextRequest, NextResponse } from 'next/server'
import { myhadithService } from '@/lib/myhadith-service'

export const dynamic = 'force-dynamic'

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
}

// GET /api/jakim/myhadith/manhal (list) OR ?id=21 (detail)
export async function GET(request: NextRequest) {
  try {
    const idParam = request.nextUrl.searchParams.get('id')
    if (idParam) {
      const id = parseInt(idParam, 10)
      if (isNaN(id) || id < 1 || id > 999999) {
        return NextResponse.json({ success: false, error: 'ID artikel Manhal tidak sah' }, { status: 400 })
      }
      const detail = await myhadithService.getManhalDetail(id)
      if (!detail) {
        return NextResponse.json({ success: false, error: 'Artikel Manhal tidak ditemui' }, { status: 404 })
      }
      return NextResponse.json({ success: true, data: detail }, { headers: CACHE_HEADERS })
    }

    const items = await myhadithService.getManhalList()
    return NextResponse.json(
      { success: true, total: items.length, items },
      { headers: CACHE_HEADERS }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memuatkan data Manhal JAKIM'
    return NextResponse.json({ success: false, error: message }, { status: 500 })
  }
}
