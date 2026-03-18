'use client'

const REC_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  strongBuy:   { label: 'Strong Buy',  color: 'text-green-800',  bg: 'bg-green-50 border-green-200' },
  buy:         { label: 'Buy',         color: 'text-green-700',  bg: 'bg-green-50 border-green-200' },
  hold:        { label: 'Hold',        color: 'text-amber-700',  bg: 'bg-amber-50 border-amber-200' },
  sell:        { label: 'Sell',        color: 'text-red-700',    bg: 'bg-red-50 border-red-200' },
  strongSell:  { label: 'Strong Sell', color: 'text-red-800',    bg: 'bg-red-50 border-red-200' },
}

interface Props {
  current: number
  mean: number | null
  low: number | null
  high: number | null
  count: number | null
  recommendation: string | null
  upside: number | null
}

export default function AnalystBar({ current, mean, low, high, count, recommendation, upside }: Props) {
  const rec = recommendation ? REC_LABELS[recommendation] : null

  const rangeMin = Math.min(current, low ?? current) * 0.92
  const rangeMax = Math.max(current, high ?? current) * 1.05
  const span     = rangeMax - rangeMin

  const pct = (v: number) => `${((v - rangeMin) / span * 100).toFixed(1)}%`

  return (
    <div className="space-y-5">
      {/* Summary row */}
      <div className="flex flex-wrap gap-4 items-start">
        {rec && (
          <div className={`border rounded-lg px-4 py-3 ${rec.bg}`}>
            <div className="text-xs text-gray-500 mb-0.5">Consensus</div>
            <div className={`text-lg font-semibold ${rec.color}`}>{rec.label}</div>
            {count && <div className="text-xs text-gray-400 mt-0.5">{count} analistas</div>}
          </div>
        )}
        {mean != null && (
          <div className="border rounded-lg px-4 py-3 bg-brand-50 border-brand-100">
            <div className="text-xs text-gray-500 mb-0.5">Target promedio</div>
            <div className="text-lg font-semibold text-brand-800">${mean.toFixed(2)}</div>
            {upside != null && (
              <div className={`text-xs mt-0.5 ${upside >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {upside > 0 ? '+' : ''}{upside.toFixed(1)}% upside
              </div>
            )}
          </div>
        )}
        {low != null && high != null && (
          <div className="border rounded-lg px-4 py-3 bg-gray-50 border-gray-200">
            <div className="text-xs text-gray-500 mb-0.5">Rango de targets</div>
            <div className="text-lg font-semibold text-gray-800">${low.toFixed(0)} – ${high.toFixed(0)}</div>
            <div className="text-xs text-gray-400 mt-0.5">mín · máx</div>
          </div>
        )}
      </div>

      {/* Visual range bar */}
      {low != null && high != null && (
        <div className="relative h-10">
          {/* track */}
          <div className="absolute inset-y-4 left-0 right-0 bg-gray-100 rounded-full h-2"/>
          {/* range fill */}
          <div
            className="absolute top-4 h-2 bg-brand-100 rounded-full"
            style={{ left: pct(low), right: `${100 - parseFloat(pct(high))}%` }}
          />
          {/* mean marker */}
          {mean != null && (
            <div
              className="absolute top-2 w-0.5 h-6 bg-brand-600 rounded-full"
              style={{ left: pct(mean), transform: 'translateX(-50%)' }}
            >
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-semibold text-brand-700 whitespace-nowrap">
                ${mean.toFixed(0)}
              </div>
            </div>
          )}
          {/* current price marker */}
          <div
            className="absolute top-2 w-0.5 h-6 bg-amber-600 rounded-full"
            style={{ left: pct(current), transform: 'translateX(-50%)' }}
          >
            <div className="absolute top-7 left-1/2 -translate-x-1/2 text-xs text-amber-700 whitespace-nowrap">
              Actual ${current.toFixed(0)}
            </div>
          </div>
          {/* low / high labels */}
          <div className="absolute bottom-0 text-xs text-gray-400" style={{ left: pct(low) }}>
            ${low.toFixed(0)}
          </div>
          <div className="absolute bottom-0 text-xs text-gray-400" style={{ left: pct(high), transform: 'translateX(-100%)' }}>
            ${high.toFixed(0)}
          </div>
        </div>
      )}
    </div>
  )
}
