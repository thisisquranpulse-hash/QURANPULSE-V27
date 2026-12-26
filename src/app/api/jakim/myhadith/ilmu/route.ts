import { NextRequest, NextResponse } from 'next/server'
import { myhadithService } from '@/lib/myhadith-service'
import type { IlmuKind } from '@/lib/myhadith-parser'

export const dynamic = 'force-dynamic'

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
}

// GET /api/jakim/myhadith/ilmu?kind=jenis|glosari (&id=1 for detail)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const rawKind = searchParams.get('kind') || 'jenis'
    if (rawKind !== 'jenis' && rawKind !== 'glosari') {
      return NextResponse.json({ success: false, error: 'Parameter kind mesti "jenis" atau "glosari"' }, { status: 400 })
    }
    const kind: IlmuKind = rawKind
    const idParam = searchParams.get('id')

    if (idParam) {
      const id = parseInt(idParam, 10)
      if (isNaN(id) || id < 1 || id > 999999) {
        return NextResponse.json({ success: false, error: 'ID istilah tidak sah' }, { status: 400 })
      }
      const detail = await myhadithService.getIlmuDetail(kind, id)
      if (!detail) {
        return NextResponse.json({ success: false, error: 'Maklumat tidak ditemui' }, { status: 404 })
      }
      return NextResponse.json({ success: true, data: detail }, { headers: CACHE_HEADERS })
    }

    const items = await myhadithService.getIlmuList(kind)
    return NextResponse.json(
      { success: true, kind, total: items.length, items },
      { headers: CACHE_HEADERS }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memuatkan data Ilmu Hadith JAKIM'
    return NextResponse.json({ success: false, error: message }, { status: 500 })
  }
}
