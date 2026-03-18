'use client'

import { useEffect, useRef } from 'react'

interface Props {
  history: { date: string; close: number }[]
  ticker: string
  currency: string
}

export default function PriceChart({ history, ticker, currency }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const chartRef  = useRef<unknown>(null)

  useEffect(() => {
    if (!canvasRef.current || history.length === 0) return

    // Dynamically import Chart.js to avoid SSR issues
    import('chart.js/auto').then(({ Chart }) => {
      if (chartRef.current) {
        (chartRef.current as { destroy(): void }).destroy()
      }

      const labels = history.map(h => {
        const d = new Date(h.date)
        return `${d.toLocaleString('es', { month: 'short' })} ${String(d.getFullYear()).slice(2)}`
      })
      const prices = history.map(h => h.close)
      const maxIdx = prices.indexOf(Math.max(...prices))

      chartRef.current = new Chart(canvasRef.current!, {
        type: 'line',
        data: {
          labels,
          datasets: [{
            data: prices,
            borderColor: '#185FA5',
            backgroundColor: 'rgba(24,95,165,0.08)',
            borderWidth: 2,
            fill: true,
            tension: 0.3,
            pointRadius: prices.map((_, i) =>
              i === prices.length - 1 || i === maxIdx ? 5 : 0),
            pointBackgroundColor: '#185FA5',
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: ctx => ` ${currency} ${ctx.parsed.y.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`,
              },
            },
          },
          scales: {
            x: {
              grid: { color: '#D3D1C7' },
              ticks: { color: '#5F5E5A', font: { size: 11 }, maxRotation: 0, maxTicksLimit: 10 },
            },
            y: {
              grid: { color: '#D3D1C7' },
              ticks: {
                color: '#5F5E5A', font: { size: 11 },
                callback: v => `$${Number(v).toLocaleString()}`,
              },
            },
          },
        },
      })
    })

    return () => {
      if (chartRef.current) {
        (chartRef.current as { destroy(): void }).destroy()
      }
    }
  }, [history, ticker, currency])

  if (history.length === 0) {
    return <div className="h-64 flex items-center justify-center text-gray-400 text-sm">Sin datos históricos</div>
  }

  // Performance table
  const prices = history.map(h => h.close)
  const cur    = prices[prices.length - 1]
  const perf   = (n: number) => prices.length > n
    ? ((cur / prices[prices.length - 1 - n]) - 1) * 100 : null

  const perfs: [string, number | null][] = [
    ['1M',  perf(1)],
    ['3M',  perf(3)],
    ['6M',  perf(6)],
    ['1A',  perf(12)],
    ['2A',  perf(Math.min(24, prices.length - 1))],
  ]

  return (
    <div className="space-y-4">
      <canvas ref={canvasRef} height={80}/>
      <div className="flex gap-3 flex-wrap">
        {perfs.map(([label, val]) => (
          <div key={label} className="flex-1 min-w-[80px] rounded-lg border border-gray-100 bg-gray-50 p-3 text-center">
            <div className="text-xs text-gray-400 mb-1">{label}</div>
            <div className={`text-base font-semibold ${val == null ? 'text-gray-400' : val >= 0 ? 'text-green-700' : 'text-red-600'}`}>
              {val == null ? '—' : `${val > 0 ? '+' : ''}${val.toFixed(1)}%`}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
