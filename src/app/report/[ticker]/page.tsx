'use client'

import { useEffect, useState, use } from 'react'
import Link from 'next/link'
import type { StockData } from '@/lib/fetchStock'
import MetricCard from '@/components/MetricCard'
import PeerTable from '@/components/PeerTable'
import AnalystBar from '@/components/AnalystBar'
import PriceChart from '@/components/PriceChart'
import ExportButton from '@/components/ExportButton'

// ── helpers ──────────────────────────────────────────────────────────────────
const fmtBig = (v: number | null) => {
  if (v == null) return '—'
  if (Math.abs(v) >= 1e12) return `$${(v / 1e12).toFixed(1)}T`
  if (Math.abs(v) >= 1e9)  return `$${(v / 1e9).toFixed(1)}B`
  if (Math.abs(v) >= 1e6)  return `$${(v / 1e6).toFixed(0)}M`
  return `$${v.toFixed(0)}`
}
const fmtPct = (v: number | null) => v == null ? '—' : `${(v * 100).toFixed(1)}%`
const fmtMx  = (v: number | null) => v == null ? '—' : `${v.toFixed(1)}x`

export default function ReportPage({ params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = use(params)
  const [data, setData]   = useState<StockData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/analyze?ticker=${ticker}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) setError(d.error)
        else setData(d)
      })
      .catch(() => setError('Error de conexión'))
  }, [ticker])

  if (error) return (
    <div className="flex flex-col items-center justify-center gap-4 min-h-[50vh]">
      <div className="text-red-600 font-medium">{error}</div>
      <Link href="/" className="btn-outline">← Volver</Link>
    </div>
  )

  if (!data) return (
    <div className="flex flex-col items-center justify-center gap-4 min-h-[50vh]">
      <div className="flex items-center gap-3 text-gray-500">
        <svg className="animate-spin w-5 h-5 text-brand-600" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
        </svg>
        Buscando datos para <span className="font-mono font-semibold text-gray-700">{ticker}</span>...
      </div>
    </div>
  )

  const upside = data.analystTargets.mean
    ? ((data.analystTargets.mean / data.price) - 1) * 100 : null

  return (
    <div className="space-y-8">

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Link href="/" className="text-sm text-gray-400 hover:text-brand-600 transition-colors">← Volver</Link>
          </div>
          <h1 className="text-3xl font-semibold text-gray-900">
            <span className="font-mono text-brand-600">{data.ticker}</span>
            {' '}<span className="text-gray-400">—</span>{' '}
            {data.company}
          </h1>
          <p className="text-gray-500 mt-1">{data.sector} · {data.industry}</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-semibold text-gray-900">
            {data.currency} {data.price.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-sm text-gray-400 mt-0.5">
            52wk: ${data.week52Low.toFixed(2)} – ${data.week52High.toFixed(2)}
          </div>
          <div className="mt-2">
            <ExportButton ticker={data.ticker} />
          </div>
        </div>
      </div>

      {/* Key metrics grid */}
      <div>
        <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">Métricas clave</h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <MetricCard label="Mkt Cap"      value={fmtBig(data.marketCap)} />
          <MetricCard label="Revenue TTM"  value={fmtBig(data.revenue)} sub={`↑ ${fmtPct(data.revenueGrowth)} i.a.`} />
          <MetricCard label="EBITDA"       value={fmtBig(data.ebitda)}  sub={fmtPct(data.ebitdaMargin) + ' mg.'} />
          <MetricCard label="Fwd P/E"      value={fmtMx(data.forwardPE)}  highlight />
          <MetricCard label="EV/EBITDA"    value={fmtMx(data.evToEbitda)} highlight />
          <MetricCard label="ROE"          value={fmtPct(data.roe)} />
          <MetricCard label="Gross Margin" value={fmtPct(data.grossMargins ?? null)} />
          <MetricCard label="FCF"          value={fmtBig(data.freeCashFlow)} />
          <MetricCard label="PEG"          value={data.pegRatio != null ? data.pegRatio.toFixed(2) : '—'} highlight />
          <MetricCard label="Beta"         value={data.beta != null ? data.beta.toFixed(2) : '—'} />
          <MetricCard label="D/E"          value={data.debtToEquity != null ? `${data.debtToEquity.toFixed(1)}x` : '—'} />
          <MetricCard label="EPS"          value={data.eps != null ? `$${data.eps.toFixed(2)}` : '—'} />
        </div>
      </div>

      {/* Price chart */}
      <div className="card p-6">
        <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-4">Evolución de precio — últimos 24 meses</h2>
        <PriceChart history={data.priceHistory} ticker={data.ticker} currency={data.currency} />
      </div>

      {/* Analyst consensus */}
      <div className="card p-6">
        <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-4">Consensus de analistas</h2>
        <AnalystBar
          current={data.price}
          mean={data.analystTargets.mean}
          low={data.analystTargets.low}
          high={data.analystTargets.high}
          count={data.analystTargets.count}
          recommendation={data.analystTargets.recommendation}
          upside={upside}
        />
      </div>

      {/* Peer table */}
      <div className="card p-6">
        <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-4">Comparativa vs peer group</h2>
        <PeerTable main={data} peers={data.peers} />
      </div>

      {/* Footer note */}
      <p className="text-xs text-gray-400 text-center pb-4">
        Datos: Yahoo Finance · Actualizado en tiempo real · No constituye asesoramiento de inversión
      </p>
    </div>
  )
}
