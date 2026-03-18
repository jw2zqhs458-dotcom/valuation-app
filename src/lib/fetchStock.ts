import yahooFinance from 'yahoo-finance2'

export interface StockData {
  ticker: string
  company: string
  sector: string
  industry: string
  price: number
  currency: string
  marketCap: number
  enterpriseValue: number
  // Valuation
  trailingPE: number | null
  forwardPE: number | null
  evToEbitda: number | null
  pegRatio: number | null
  priceToSales: number | null
  // Financials
  revenue: number | null
  revenueGrowth: number | null
  ebitda: number | null
  ebitdaMargin: number | null
  netIncome: number | null
  grossMargin: number | null
  operatingMargin: number | null
  freeCashFlow: number | null
  eps: number | null
  roe: number | null
  roic: number | null
  debtToEquity: number | null
  // Stock performance
  week52High: number
  week52Low: number
  beta: number | null
  // History
  priceHistory: { date: string; close: number }[]
  // Peers (from same industry)
  peers: PeerData[]
  // Analyst targets
  analystTargets: {
    mean: number | null
    high: number | null
    low: number | null
    count: number | null
    recommendation: string | null
  }
}

export interface PeerData {
  ticker: string
  name: string
  marketCap: number | null
  revenue: number | null
  revenueGrowth: number | null
  forwardPE: number | null
  evToEbitda: number | null
  pegRatio: number | null
  roe: number | null
}

function fmt(v: number | undefined | null): number | null {
  if (v == null || isNaN(v) || !isFinite(v)) return null
  return v
}

export async function fetchStockData(ticker: string): Promise<StockData> {
  const [quote, summary, history] = await Promise.all([
    yahooFinance.quote(ticker),
    yahooFinance.quoteSummary(ticker, {
      modules: [
        'summaryProfile', 'financialData', 'defaultKeyStatistics',
        'incomeStatementHistory', 'recommendationTrend',
      ],
    }),
    yahooFinance.historical(ticker, {
      period1: new Date(Date.now() - 730 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      interval: '1mo',
    }),
  ])

  const fd   = summary.financialData
  const ks   = summary.defaultKeyStatistics
  const prof = summary.summaryProfile

  // Monthly price history (last 24 months)
  const priceHistory = history
    .filter(h => h.close != null)
    .map(h => ({
      date: h.date.toISOString().split('T')[0],
      close: Math.round(h.close! * 100) / 100,
    }))

  // Compute revenue growth from income statement
  const incomeStmts = summary.incomeStatementHistory?.incomeStatementHistory
  let revenueGrowth: number | null = null
  if (incomeStmts && incomeStmts.length >= 2) {
    const r0 = incomeStmts[0]?.totalRevenue
    const r1 = incomeStmts[1]?.totalRevenue
    if (r0 && r1 && r1 !== 0) revenueGrowth = (r0 - r1) / Math.abs(r1)
  }
  // Prefer Yahoo's built-in revenue growth
  if (fd?.revenueGrowth) revenueGrowth = fd.revenueGrowth

  // Analyst consensus
  const rtrend = summary.recommendationTrend?.trend?.[0]
  const totalRecs = rtrend
    ? (rtrend.strongBuy || 0) + (rtrend.buy || 0) + (rtrend.hold || 0) + (rtrend.sell || 0) + (rtrend.strongSell || 0)
    : null

  // Derive peers from sector (we'll use a curated list based on industry)
  const peers = await fetchPeers(ticker, prof?.industry || '')

  const revenue = fd?.totalRevenue ?? null
  const ebitda  = fd?.ebitda ?? null

  return {
    ticker: ticker.toUpperCase(),
    company: quote.longName || quote.shortName || ticker,
    sector: prof?.sector || 'N/D',
    industry: prof?.industry || 'N/D',
    price: quote.regularMarketPrice || 0,
    currency: quote.currency || 'USD',
    marketCap: quote.marketCap || 0,
    enterpriseValue: fmt(ks?.enterpriseValue) ?? 0,

    trailingPE: fmt(quote.trailingPE ?? ks?.trailingPE),
    forwardPE:  fmt(quote.forwardPE  ?? ks?.forwardPE),
    evToEbitda: ebitda && (ks?.enterpriseValue ?? 0) > 0
      ? fmt((ks!.enterpriseValue!) / ebitda)
      : null,
    pegRatio:      fmt(ks?.pegRatio),
    priceToSales:  fmt(ks?.priceToSalesTrailing12Months),

    revenue:        fmt(revenue),
    revenueGrowth:  fmt(revenueGrowth),
    ebitda:         fmt(ebitda),
    ebitdaMargin:   revenue && ebitda ? fmt(ebitda / revenue) : null,
    netIncome:      fmt(fd?.netIncomeToCommon),
    grossMargin:    fmt(fd?.grossMargins),
    operatingMargin:fmt(fd?.operatingMargins),
    freeCashFlow:   fmt(fd?.freeCashflow),
    eps:            fmt(ks?.trailingEps),
    roe:            fmt(fd?.returnOnEquity),
    roic:           fmt(fd?.returnOnAssets), // proxy
    debtToEquity:   fmt(fd?.debtToEquity),

    week52High: quote.fiftyTwoWeekHigh || 0,
    week52Low:  quote.fiftyTwoWeekLow  || 0,
    beta:       fmt(quote.beta ?? ks?.beta),

    priceHistory,
    peers,

    analystTargets: {
      mean:           fmt(fd?.targetMeanPrice),
      high:           fmt(fd?.targetHighPrice),
      low:            fmt(fd?.targetLowPrice),
      count:          fd?.numberOfAnalystOpinions ?? null,
      recommendation: fd?.recommendationKey ?? null,
    },
  }
}

// Fetch a handful of peers from the same industry
async function fetchPeers(mainTicker: string, industry: string): Promise<PeerData[]> {
  // Curated peer groups by industry keyword
  const PEER_MAP: Record<string, string[]> = {
    'Internet Retail':              ['AMZN', 'SE', 'NU', 'PAGS', 'STNE', 'PDD', 'CPNG'],
    'E-Commerce':                   ['AMZN', 'SE', 'NU', 'PAGS', 'STNE'],
    'Software':                     ['MSFT', 'GOOGL', 'ORCL', 'SAP', 'CRM'],
    'Semiconductors':               ['NVDA', 'AMD', 'INTC', 'TSM', 'AVGO'],
    'Electric Utilities':           ['NEE', 'D', 'DUK', 'SO', 'AEP'],
    'Oil Gas E&P':                  ['XOM', 'CVX', 'COP', 'EOG', 'PXD'],
    'Independent Power':            ['VST', 'NRG', 'CEPU', 'VIST', 'TGS'],
    'Banks':                        ['JPM', 'BAC', 'WFC', 'C', 'GS'],
    'Financial Services':           ['V', 'MA', 'PYPL', 'SQ', 'NU'],
    'default':                      ['SPY', 'QQQ'],
  }

  const key = Object.keys(PEER_MAP).find(k =>
    industry.toLowerCase().includes(k.toLowerCase())
  ) || 'default'

  const peerTickers = PEER_MAP[key]
    .filter(t => t !== mainTicker.toUpperCase())
    .slice(0, 5)

  const results: PeerData[] = []
  await Promise.allSettled(peerTickers.map(async pt => {
    try {
      const [q, s] = await Promise.all([
        yahooFinance.quote(pt),
        yahooFinance.quoteSummary(pt, { modules: ['financialData', 'defaultKeyStatistics'] }),
      ])
      const fd2 = s.financialData
      const ks2 = s.defaultKeyStatistics
      results.push({
        ticker: pt,
        name:   q.longName || q.shortName || pt,
        marketCap:    fmt(q.marketCap),
        revenue:      fmt(fd2?.totalRevenue),
        revenueGrowth:fmt(fd2?.revenueGrowth),
        forwardPE:    fmt(q.forwardPE ?? ks2?.forwardPE),
        evToEbitda:   fd2?.ebitda && ks2?.enterpriseValue
          ? fmt(ks2.enterpriseValue / fd2.ebitda) : null,
        pegRatio:     fmt(ks2?.pegRatio),
        roe:          fmt(fd2?.returnOnEquity),
      })
    } catch { /* skip if ticker fails */ }
  }))

  return results
}
