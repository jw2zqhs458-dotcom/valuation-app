import { NextRequest, NextResponse } from 'next/server'
import { fetchStockData } from '@/lib/fetchStock'

export const runtime = 'nodejs'
export const maxDuration = 30

export async function GET(req: NextRequest) {
  const ticker = req.nextUrl.searchParams.get('ticker')?.toUpperCase()
  if (!ticker) {
    return NextResponse.json({ error: 'ticker is required' }, { status: 400 })
  }

  try {
    const data = await fetchStockData(ticker)
    return NextResponse.json(data)
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error fetching data'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
