import type { StockData, PeerData } from '@/lib/fetchStock'

const fmtBig = (v: number | null) => {
  if (v == null) return '—'
  if (Math.abs(v) >= 1e12) return `$${(v / 1e12).toFixed(1)}T`
  if (Math.abs(v) >= 1e9)  return `$${(v / 1e9).toFixed(1)}B`
  if (Math.abs(v) >= 1e6)  return `$${(v / 1e6).toFixed(0)}M`
  return `$${v.toFixed(0)}`
}
const fmtPct = (v: number | null) => v == null ? '—' : `${(v * 100).toFixed(1)}%`
const fmtMx  = (v: number | null) => v == null ? '—' : `${v.toFixed(1)}x`
const fmtN   = (v: number | null) => v == null ? '—' : v.toFixed(2)

interface Props { main: StockData; peers: PeerData[] }

const cols = ['Ticker', 'Empresa', 'Mkt Cap', 'Rev. TTM', 'Crec. Rev.', 'Fwd P/E', 'EV/EBITDA', 'PEG', 'ROE']

export default function PeerTable({ main, peers }: Props) {
  const rows = [
    {
      ticker: main.ticker, name: main.company, highlight: true,
      marketCap: main.marketCap, revenue: main.revenue,
      revenueGrowth: main.revenueGrowth, forwardPE: main.forwardPE,
      evToEbitda: main.evToEbitda, pegRatio: main.pegRatio, roe: main.roe,
    },
    ...peers.map(p => ({ ...p, highlight: false })),
  ]

  return (
    <div className="overflow-x-auto -mx-2">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="bg-brand-800 text-white">
            {cols.map(c => (
              <th key={c} className="px-3 py-2.5 text-center font-medium text-xs tracking-wide first:text-left whitespace-nowrap">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={r.ticker}
              className={`border-b border-gray-100 ${r.highlight
                ? 'bg-brand-50 font-medium text-brand-800'
                : i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
            >
              <td className="px-3 py-2.5 font-mono font-semibold">{r.ticker}</td>
              <td className="px-3 py-2.5 max-w-[180px] truncate text-left">{r.name}</td>
              <td className="px-3 py-2.5 text-center tabular-nums">{fmtBig(r.marketCap ?? null)}</td>
              <td className="px-3 py-2.5 text-center tabular-nums">{fmtBig(r.revenue ?? null)}</td>
              <td className="px-3 py-2.5 text-center tabular-nums">
                <span className={`${(r.revenueGrowth ?? 0) >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                  {fmtPct(r.revenueGrowth ?? null)}
                </span>
              </td>
              <td className="px-3 py-2.5 text-center tabular-nums font-semibold text-brand-700">
                {fmtMx(r.forwardPE ?? null)}
              </td>
              <td className="px-3 py-2.5 text-center tabular-nums">{fmtMx(r.evToEbitda ?? null)}</td>
              <td className="px-3 py-2.5 text-center tabular-nums">{fmtN(r.pegRatio ?? null)}</td>
              <td className="px-3 py-2.5 text-center tabular-nums">{fmtPct(r.roe ?? null)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
