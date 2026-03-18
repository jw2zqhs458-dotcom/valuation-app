import { NextRequest, NextResponse } from 'next/server'
import { fetchStockData } from '@/lib/fetchStock'
import { generateDocx } from '@/lib/docxGen'
import { genPriceHistoryChart, genPeerChart } from '@/lib/charts'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req: NextRequest) {
  const { ticker, format = 'docx' } = await req.json() as { ticker: string; format?: string }

  if (!ticker) {
    return NextResponse.json({ error: 'ticker is required' }, { status: 400 })
  }

  try {
    const data  = await fetchStockData(ticker.toUpperCase())
    const img1  = await genPriceHistoryChart(data)
    const img2  = await genPeerChart(data)
    const docxBuf = await generateDocx(data, img1, img2)

    const filename = `${ticker.toUpperCase()}_Valuation_${new Date().toISOString().slice(0,10)}`

    if (format === 'docx') {
      return new NextResponse(docxBuf, {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'Content-Disposition': `attachment; filename="${filename}.docx"`,
        },
      })
    }

    // PDF: convert via LibreOffice subprocess (available on Linux deployment)
    // For Vercel, we fall back to returning docx with note.
    // For self-hosted (Railway / Render), uncomment the block below.
    /*
    const { execSync } = await import('child_process')
    const tmp = `/tmp/${filename}`
    require('fs').writeFileSync(`${tmp}.docx`, docxBuf)
    execSync(`soffice --headless --convert-to pdf --outdir /tmp "${tmp}.docx"`)
    const pdfBuf = require('fs').readFileSync(`${tmp}.pdf`)
    return new NextResponse(pdfBuf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}.pdf"`,
      },
    })
    */

    // Vercel fallback: return DOCX (rename as PDF not possible without LibreOffice)
    return new NextResponse(docxBuf, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${filename}.docx"`,
        'X-Export-Note': 'PDF requires self-hosted deployment with LibreOffice',
      },
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Export error'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
