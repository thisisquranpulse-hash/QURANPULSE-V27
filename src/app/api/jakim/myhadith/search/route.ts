import { NextRequest, NextResponse } from 'next/server'
import { myhadithService } from '@/lib/myhadith-service'

export const dynamic = 'force-dynamic'

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400',
}

// GET /api/jakim/myhadith/search?keyword=niat&koleksi_id=88&status_id=1&page=1
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const keyword = searchParams.get('keyword') || ''
    const koleksiParam = searchParams.get('koleksi_id')
    const statusParam = searchParams.get('status_id')
    const pageParam = searchParams.get('page')

    const koleksiId = koleksiParam ? parseInt(koleksiParam, 10) : undefined
    const statusId = statusParam ? parseInt(statusParam, 10) : undefined
    const page = pageParam ? parseInt(pageParam, 10) : 1

    if (koleksiParam && (isNaN(koleksiId!) || koleksiId! < 1)) {
      return NextResponse.json({ success: false, error: 'Parameter koleksi_id tidak sah' }, { status: 400 })
    }
    if (statusParam && (isNaN(statusId!) || statusId! < 1)) {
      return NextResponse.json({ success: false, error: 'Parameter status_id tidak sah' }, { status: 400 })
    }
    if (pageParam && (isNaN(page) || page < 1 || page > 100)) {
      return NextResponse.json({ success: false, error: 'Parameter page tidak sah' }, { status: 400 })
    }

    const result = await myhadithService.searchHadith({
      keyword,
      koleksiId,
      statusId,
      page,
    })

    return NextResponse.json(
      {
        success: true,
        ...result,
        collections: myhadithService.getCollections(),
        statuses: myhadithService.getStatuses(),
      },
      { headers: CACHE_HEADERS }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal mencari data myHadith JAKIM'
    return NextResponse.json({ success: false, error: message }, { status: 500 })
  }
}
