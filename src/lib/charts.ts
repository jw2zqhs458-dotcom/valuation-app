import { ChartJSNodeCanvas } from 'chartjs-node-canvas'
import type { StockData } from './fetchStock'

const W = 900
const renderer = new ChartJSNodeCanvas({ width: W, height: 520, backgroundColour: 'white' })
const rendererPerf = new ChartJSNodeCanvas({ width: W, height: 320, backgroundColour: 'white' })
const rendererPeers = new ChartJSNodeCanvas({ width: W, height: 460, backgroundColour: 'white' })

// ── PALETTE ──────────────────────────────────────────────────────────────────
const BLUE    = '#185FA5'
const BLUE_BG = 'rgba(24,95,165,0.12)'
const GREEN   = '#3B6D11'
const RED     = '#A32D2D'
const AMBER   = '#854F0B'
const GRAY    = '#5F5E5A'
const GRID    = '#D3D1C7'

// ── CHART 1: price history (line) ────────────────────────────────────────────
export async function genPriceHistoryChart(data: StockData): Promise<Buffer> {
  const { priceHistory, ticker } = data
  const labels = priceHistory.map(p => {
    const d = new Date(p.date)
    return `${d.toLocaleString('es', { month: 'short' })} ${String(d.getFullYear()).slice(2)}`
  })
  const prices = priceHistory.map(p => p.close)
  const maxPrice = Math.max(...prices)
  const maxIdx   = prices.indexOf(maxPrice)

  return renderer.renderToBuffer({
    type: 'line',
    data: {
      labels,
      datasets: [{
        data: prices,
        borderColor: BLUE,
        backgroundColor: BLUE_BG,
        borderWidth: 2,
        fill: true,
        tension: 0.3,
        pointRadius: prices.map((_, i) => i === prices.length - 1 || i === maxIdx ? 5 : 0),
        pointBackgroundColor: BLUE,
      }],
    },
    options: {
      responsive: false,
      plugins: {
        legend: { display: false },
        title: {
          display: true,
          text: `Evolución de precio — ${ticker}  (últimos 24 meses)`,
          font: { size: 13, weight: 'bold' }, color: '#042C53', padding: { bottom: 12 },
        },
        annotation: {},
      },
      scales: {
        x: { grid: { color: GRID }, ticks: { color: GRAY, font: { size: 10 }, maxRotation: 0 } },
        y: {
          grid: { color: GRID }, ticks: { color: GRAY, font: { size: 10 },
            callback: (v) => `$${Number(v).toLocaleString()}`,
          },
        },
      },
    },
  })
}

// ── CHART 2: performance bar chart ───────────────────────────────────────────
export async function genPerformanceChart(data: StockData): Promise<Buffer> {
  const prices = data.priceHistory.map(p => p.close)
  const cur    = prices[prices.length - 1]
  const lookback = (n: number) => prices.length > n
    ? ((cur / prices[prices.length - 1 - n]) - 1) * 100 : null

  const perfs: Record<string, number | null> = {
    '1M': lookback(1), '3M': lookback(3), '6M': lookback(6),
    '1A': lookback(12), '2A': lookback(Math.min(24, prices.length - 1)),
  }
  const labels = Object.keys(perfs)
  const values = labels.map(k => perfs[k] ?? 0)

  return rendererPerf.renderToBuffer({
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: values.map(v => v >= 0 ? GREEN : RED),
        borderRadius: 4,
      }],
    },
    options: {
      responsive: false,
      plugins: {
        legend: { display: false },
        title: {
          display: true, text: 'Retorno por plazo (%)',
          font: { size: 12 }, color: '#444441', padding: { bottom: 10 },
        },
        datalabels: {},
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: GRAY, font: { size: 11 } } },
        y: {
          grid: { color: GRID }, ticks: { color: GRAY, font: { size: 10 },
            callback: (v) => `${v > 0 ? '+' : ''}${Number(v).toFixed(0)}%`,
          },
        },
      },
    },
  })
}

// ── CHART 3: peer comparison (horizontal bar — Forward P/E) ──────────────────
export async function genPeerChart(data: StockData): Promise<Buffer> {
  const main = { ticker: data.ticker, forwardPE: data.forwardPE }
  const all  = [main, ...data.peers]
    .filter(p => p.forwardPE != null)
    .sort((a, b) => (b.forwardPE ?? 0) - (a.forwardPE ?? 0))

  const labels = all.map(p => p.ticker)
  const values = all.map(p => p.forwardPE ?? 0)

  return rendererPeers.renderToBuffer({
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: labels.map(l => l === data.ticker ? BLUE : `${BLUE}55`),
        borderRadius: 4,
        label: 'Forward P/E',
      }],
    },
    options: {
      indexAxis: 'y' as const,
      responsive: false,
      plugins: {
        legend: { display: false },
        title: {
          display: true,
          text: `Comparativa Forward P/E — ${data.ticker} vs peer group`,
          font: { size: 13, weight: 'bold' }, color: '#042C53', padding: { bottom: 12 },
        },
      },
      scales: {
        x: {
          grid: { color: GRID }, ticks: { color: GRAY, font: { size: 10 },
            callback: (v) => `${v}x`,
          },
        },
        y: { grid: { display: false }, ticks: { color: GRAY, font: { size: 11 } } },
      },
    },
  })
}
