'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const QUICK_TICKERS = [
  { ticker: 'MELI', label: 'MercadoLibre' },
  { ticker: 'PAM',  label: 'Pampa Energía' },
  { ticker: 'VIST', label: 'Vista Energy' },
  { ticker: 'GGAL', label: 'Grupo Galicia' },
  { ticker: 'NVDA', label: 'Nvidia' },
  { ticker: 'AMZN', label: 'Amazon' },
  { ticker: 'MSFT', label: 'Microsoft' },
  { ticker: 'NU',   label: 'Nu Holdings' },
]

export default function HomePage() {
  const [ticker, setTicker] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const go = (t: string) => {
    const clean = t.trim().toUpperCase()
    if (!clean) return
    setLoading(true)
    router.push(`/report/${clean}`)
  }

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center gap-10">

      {/* Hero */}
      <div className="text-center space-y-3 max-w-2xl">
        <h1 className="text-4xl font-semibold text-gray-900">
          Análisis de valuación <span className="text-brand-600">en segundos</span>
        </h1>
        <p className="text-gray-500 text-lg">
          Ingresá un ticker y generamos el informe completo con gráficos, métricas, peer group y price targets — listo para descargar en DOCX.
        </p>
      </div>

      {/* Search box */}
      <div className="w-full max-w-lg space-y-3">
        <div className="flex gap-2">
          <input
            className="input text-lg font-mono uppercase flex-1"
            placeholder="Ej: MELI, PAM, NVDA..."
            value={ticker}
            onChange={e => setTicker(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === 'Enter' && go(ticker)}
            autoFocus
          />
          <button
            className="btn-primary px-7 text-base"
            onClick={() => go(ticker)}
            disabled={!ticker.trim() || loading}
          >
            {loading ? (
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
              </svg>
            ) : 'Analizar'}
          </button>
        </div>

        {/* Quick picks */}
        <div className="flex flex-wrap gap-2 justify-center">
          {QUICK_TICKERS.map(q => (
            <button
              key={q.ticker}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-600 hover:border-brand-600 hover:text-brand-600 hover:bg-brand-50 transition-all"
              onClick={() => go(q.ticker)}
            >
              <span className="font-mono font-medium">{q.ticker}</span>
              <span className="text-gray-400 ml-1 text-xs">{q.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Feature pills */}
      <div className="flex flex-wrap gap-3 justify-center text-xs text-gray-500">
        {[
          'Datos en tiempo real · Yahoo Finance',
          'Métricas financieras TTM',
          'Peer group automático',
          'Gráficos de precio y peers',
          'Descarga en DOCX',
        ].map(f => (
          <span key={f} className="px-3 py-1 rounded-full bg-gray-100 border border-gray-200">{f}</span>
        ))}
      </div>
    </div>
  )
}
