import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, VerticalAlign, TabStopType, LevelFormat, SimpleField, ImageRun,
} from 'docx'
import type { StockData } from './fetchStock'

// ── PALETTE ──────────────────────────────────────────────────────────────────
const C = {
  blue_900:'042C53', blue_800:'0C447C', blue_600:'185FA5',
  blue_100:'B5D4F4', blue_50:'E6F1FB',
  teal_800:'085041', teal_50:'E1F5EE',
  amber_50:'FAEEDA', amber_800:'633806',
  green_600:'3B6D11', green_50:'EAF3DE',
  red_600:'A32D2D', red_50:'FCEBEB',
  gray_700:'444441', gray_500:'5F5E5A',
  gray_100:'D3D1C7', gray_50:'F1EFE8',
  white:'FFFFFF', black:'000000',
}

// A4 portrait
const PAGE     = { width: 11906, height: 16838 }
const MARGIN   = { top: 1134, right: 1134, bottom: 1134, left: 1134 }
const CONTENT_W = PAGE.width - MARGIN.left - MARGIN.right

// ── HELPERS ──────────────────────────────────────────────────────────────────
const bThin    = { style: BorderStyle.SINGLE, size: 1, color: C.gray_100 }
const bAll     = { top: bThin, bottom: bThin, left: bThin, right: bThin }
const bNone    = { style: BorderStyle.NONE, size: 0, color: C.white }
const bAllNone = { top: bNone, bottom: bNone, left: bNone, right: bNone }

const t = (str: string, opts: Record<string, unknown> = {}) =>
  new TextRun({ text: str, font: 'Arial', size: 20, ...opts })

const spacer = (after = 200) =>
  new Paragraph({ children: [t('')], spacing: { after } })

const divider = (color = C.blue_600, size = 6) =>
  new Paragraph({
    border: { bottom: { style: BorderStyle.SINGLE, size, color, space: 1 } },
    spacing: { after: 160 }, children: [t('')],
  })

const sectionTitle = (label: string, level = 1) =>
  new Paragraph({
    heading: level === 1 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2,
    spacing: { before: level === 1 ? 280 : 200, after: 120 },
    children: [t(label, { bold: true, size: level === 1 ? 30 : 24,
      color: level === 1 ? C.blue_800 : C.blue_600 })],
  })

const hCell = (label: string, bg = C.blue_600, fg = C.white, w?: number) =>
  new TableCell({
    borders: bAll, shading: { fill: bg, type: ShadingType.CLEAR },
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    verticalAlign: VerticalAlign.CENTER,
    ...(w ? { width: { size: w, type: WidthType.DXA } } : {}),
    children: [new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { after: 0 },
      children: [t(label, { bold: true, size: 17, color: fg })],
    })],
  })

const dCell = (label: string, opts: {
  bg?: string, bold?: boolean, color?: string,
  align?: AlignmentType, size?: number, w?: number,
} = {}) => {
  const { bg = C.white, bold = false, color = C.black, align = AlignmentType.CENTER, size = 18, w } = opts
  return new TableCell({
    borders: bAll, shading: { fill: bg, type: ShadingType.CLEAR },
    margins: { top: 70, bottom: 70, left: 110, right: 110 },
    verticalAlign: VerticalAlign.CENTER,
    ...(w ? { width: { size: w, type: WidthType.DXA } } : {}),
    children: [new Paragraph({
      alignment: align, spacing: { after: 0 },
      children: [t(label, { bold, size, color })],
    })],
  })
}

const imgPara = (buf: Buffer, origW: number, origH: number, dxaW: number, caption?: string) => {
  const pxW = Math.round(dxaW / 1440 * 96)
  const pxH = Math.round(origH / origW * pxW)
  const items: Paragraph[] = [
    new Paragraph({
      spacing: { after: 60 },
      children: [new ImageRun({ data: buf, transformation: { width: pxW, height: pxH }, type: 'png' })],
    }),
  ]
  if (caption) items.push(new Paragraph({
    spacing: { after: 160 },
    children: [t(caption, { size: 15, italics: true, color: C.gray_500 })],
  }))
  return items
}

// ── FORMATTING HELPERS ────────────────────────────────────────────────────────
const fmtNum = (v: number | null, suffix = '', decimals = 1) =>
  v == null ? '—' : `${v.toFixed(decimals)}${suffix}`

const fmtBig = (v: number | null) => {
  if (v == null) return '—'
  if (Math.abs(v) >= 1e12) return `$${(v / 1e12).toFixed(1)}T`
  if (Math.abs(v) >= 1e9)  return `$${(v / 1e9).toFixed(1)}B`
  if (Math.abs(v) >= 1e6)  return `$${(v / 1e6).toFixed(0)}M`
  return `$${v.toFixed(0)}`
}

const fmtPct = (v: number | null) =>
  v == null ? '—' : `${(v * 100).toFixed(1)}%`

const fmtMx = (v: number | null) =>
  v == null ? '—' : `${v.toFixed(1)}x`

// ── SECTIONS ──────────────────────────────────────────────────────────────────

function coverSection(d: StockData) {
  const cols = [2000, 2000, 2000, 3638]
  return [
    new Paragraph({
      shading: { fill: C.blue_900, type: ShadingType.CLEAR }, spacing: { after: 0 },
      children: [
        t(`  ${d.ticker}  `, { bold: true, size: 64, color: C.white }),
        t(`  ${d.company}`, { size: 36, color: C.blue_100 }),
      ],
    }),
    new Paragraph({
      shading: { fill: C.blue_800, type: ShadingType.CLEAR }, spacing: { after: 0 },
      children: [t('  Análisis de Valuación — Empresa Pública  ', { size: 20, color: C.blue_100, italics: true })],
    }),
    spacer(280),
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: cols,
      rows: [
        new TableRow({ children: [
          hCell('Sector',       C.blue_50, C.blue_800, cols[0]),
          hCell('Industria',    C.blue_50, C.blue_800, cols[1]),
          hCell('Fecha',        C.blue_50, C.blue_800, cols[2]),
          hCell('Precio actual',C.blue_50, C.blue_800, cols[3]),
        ]}),
        new TableRow({ children: [
          dCell(d.sector,   { bg: C.white, size: 18 }),
          dCell(d.industry, { bg: C.white, size: 17 }),
          dCell(new Date().toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' }),
                { bg: C.white, size: 18 }),
          dCell(`${d.currency} ${d.price.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`,
                { bg: C.white, bold: true, size: 20, color: C.blue_800 }),
        ]}),
      ],
    }),
    spacer(200),
    divider(C.blue_600, 4),
  ]
}

function financialsSection(d: StockData) {
  const CARD_W = Math.floor(CONTENT_W / 3)
  const metrics = [
    { label: 'Market Cap', value: fmtBig(d.marketCap), delta: '', dir: '' },
    { label: 'Revenue TTM',value: fmtBig(d.revenue), delta: d.revenueGrowth != null ? `↑ ${fmtPct(d.revenueGrowth)} i.a.` : '', dir: 'up' },
    { label: 'EBITDA TTM', value: fmtBig(d.ebitda), delta: d.ebitdaMargin != null ? `Mg. ${fmtPct(d.ebitdaMargin)}` : '', dir: '' },
    { label: 'Net Income',  value: fmtBig(d.netIncome), delta: `Mg. ${fmtPct(d.netIncome && d.revenue ? d.netIncome / d.revenue : null)}`, dir: 'up' },
    { label: 'Trailing P/E',value: fmtMx(d.trailingPE), delta: `Fwd: ${fmtMx(d.forwardPE)}`, dir: '' },
    { label: 'EV/EBITDA',   value: fmtMx(d.evToEbitda), delta: `PEG: ${fmtNum(d.pegRatio)}`, dir: '' },
    { label: 'Gross Margin',value: fmtPct(d.grossMargins ?? null), delta: `Op.: ${fmtPct(d.operatingMargin)}`, dir: '' },
    { label: 'ROE',          value: fmtPct(d.roe), delta: `Beta: ${fmtNum(d.beta)}`, dir: '' },
    { label: 'Free Cash Flow',value: fmtBig(d.freeCashFlow), delta: `D/E: ${fmtNum(d.debtToEquity)}x`, dir: '' },
  ]

  const rows = []
  for (let i = 0; i < metrics.length; i += 3) {
    const slice = metrics.slice(i, i + 3)
    while (slice.length < 3) slice.push({ label: '', value: '', delta: '', dir: '' })
    rows.push(new TableRow({
      children: slice.map(m => new TableCell({
        borders: bAll, shading: { fill: m.value ? C.blue_50 : C.white, type: ShadingType.CLEAR },
        margins: { top: 100, bottom: 100, left: 140, right: 140 },
        width: { size: CARD_W, type: WidthType.DXA },
        children: [
          new Paragraph({ spacing: { after: 20 }, children: [t(m.label, { size: 15, color: C.gray_500 })] }),
          new Paragraph({ spacing: { after: 20 }, children: [
            t(m.value, { bold: true, size: 28, color: m.value ? C.blue_800 : C.white }),
          ] }),
          new Paragraph({ spacing: { after: 0 }, children: [
            t(m.delta, { size: 16, color: m.dir === 'up' ? C.green_600 : m.dir === 'down' ? C.red_600 : C.gray_500 }),
          ] }),
        ],
      })),
    }))
  }

  return [
    sectionTitle('2.  Métricas financieras clave'),
    new Table({ width: { size: CONTENT_W, type: WidthType.DXA },
      columnWidths: [CARD_W, CARD_W, CARD_W], rows }),
    spacer(80),
    new Paragraph({ spacing: { after: 160 }, children: [
      t('Fuente: Yahoo Finance / SEC filings. Período: últimos doce meses (TTM).', { size: 16, italics: true, color: C.gray_500 })
    ] }),
  ]
}

function peerSection(d: StockData) {
  const COLS = [980, 1520, 1000, 1000, 900, 900, 1000, 750, 789]
  COLS[COLS.length - 1] += CONTENT_W - COLS.reduce((a, b) => a + b, 0)
  const headers = ['Ticker', 'Empresa', 'Mkt Cap', 'Rev. TTM', 'Crec.', 'Fwd P/E', 'EV/EBITDA', 'PEG', 'ROE']

  const hRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) => hCell(h, C.blue_800, C.white, COLS[i])),
  })

  const mainRow = new TableRow({ children: [
    dCell(d.ticker,             { bg: C.blue_50, bold: true, color: C.blue_800 }),
    dCell(d.company.slice(0, 22), { bg: C.blue_50, bold: true, color: C.blue_800, size: 17, align: AlignmentType.LEFT }),
    dCell(fmtBig(d.marketCap),  { bg: C.blue_50, size: 17 }),
    dCell(fmtBig(d.revenue),    { bg: C.blue_50, size: 17 }),
    dCell(fmtPct(d.revenueGrowth), { bg: C.blue_50, size: 17 }),
    dCell(fmtMx(d.forwardPE),  { bg: C.blue_50, size: 17 }),
    dCell(fmtMx(d.evToEbitda), { bg: C.blue_50, size: 17 }),
    dCell(fmtNum(d.pegRatio),  { bg: C.blue_50, size: 17 }),
    dCell(fmtPct(d.roe),       { bg: C.blue_50, size: 17 }),
  ]})

  const peerRows = d.peers.map(p => new TableRow({ children: [
    dCell(p.ticker,                     { size: 18 }),
    dCell((p.name || p.ticker).slice(0, 22), { size: 17, align: AlignmentType.LEFT }),
    dCell(fmtBig(p.marketCap),          { size: 17 }),
    dCell(fmtBig(p.revenue),            { size: 17 }),
    dCell(fmtPct(p.revenueGrowth),      { size: 17 }),
    dCell(fmtMx(p.forwardPE),          { size: 17 }),
    dCell(fmtMx(p.evToEbitda),         { size: 17 }),
    dCell(fmtNum(p.pegRatio),           { size: 17 }),
    dCell(fmtPct(p.roe),               { size: 17 }),
  ]}))

  return [
    sectionTitle('3.  Comparativa de múltiplos vs. peer group'),
    new Table({ width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: COLS,
      rows: [hRow, mainRow, ...peerRows] }),
    spacer(80),
    new Paragraph({ spacing: { after: 160 }, children: [
      t('Fila resaltada = empresa analizada. Fuente: Yahoo Finance. Datos en tiempo real.', { size: 16, italics: true, color: C.gray_500 })
    ] }),
  ]
}

function analystSection(d: StockData) {
  const at = d.analystTargets
  const recMap: Record<string, string> = {
    strongBuy: 'Strong Buy', buy: 'Buy', hold: 'Hold', sell: 'Sell', strongSell: 'Strong Sell',
  }
  const rec = at.recommendation ? (recMap[at.recommendation] || at.recommendation) : '—'
  const upside = at.mean && d.price ? ((at.mean / d.price) - 1) * 100 : null

  const COLS4 = [CONTENT_W / 4, CONTENT_W / 4, CONTENT_W / 4, CONTENT_W - Math.floor(CONTENT_W / 4) * 3]

  return [
    sectionTitle('4.  Consensus de analistas'),
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      columnWidths: COLS4.map(Math.floor),
      rows: [
        new TableRow({ children: [
          hCell('Rating consensus', C.gray_50, C.gray_700),
          hCell('Target promedio',  C.gray_50, C.gray_700),
          hCell('Rango',            C.gray_50, C.gray_700),
          hCell('Upside implícito', C.gray_50, C.gray_700),
        ]}),
        new TableRow({ children: [
          new TableCell({
            borders: bAll, shading: { fill: C.green_50, type: ShadingType.CLEAR },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 },
              children: [t(rec, { bold: true, size: 24, color: C.green_600 })] })],
          }),
          dCell(at.mean ? `$${at.mean.toFixed(2)}` : '—', { bold: true, size: 22, color: C.blue_800 }),
          dCell(at.low && at.high ? `$${at.low.toFixed(0)} – $${at.high.toFixed(0)}` : '—', { size: 18 }),
          dCell(upside != null ? `+${upside.toFixed(1)}%` : '—', { bold: true, size: 22, color: C.green_600 }),
        ]}),
      ],
    }),
    spacer(160),
  ]
}

// ── MAIN EXPORT ──────────────────────────────────────────────────────────────

export async function generateDocx(
  data: StockData,
  img1: Buffer,
  img2: Buffer,
): Promise<Buffer> {
  const doc = new Document({
    styles: {
      default: { document: { run: { font: 'Arial', size: 20 } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal',
          run: { size: 30, bold: true, font: 'Arial', color: C.blue_800 },
          paragraph: { spacing: { before: 280, after: 120 }, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal',
          run: { size: 24, bold: true, font: 'Arial', color: C.blue_600 },
          paragraph: { spacing: { before: 200, after: 100 }, outlineLevel: 1 } },
      ],
    },
    numbering: {
      config: [{ reference: 'bullets', levels: [{
        level: 0, format: LevelFormat.BULLET, text: '\u2022',
        alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 560, hanging: 280 } } },
      }] }],
    },
    sections: [{
      properties: { page: { size: { width: PAGE.width, height: PAGE.height }, margin: MARGIN } },
      headers: {
        default: new Header({ children: [new Paragraph({
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.blue_600, space: 1 } },
          spacing: { after: 60 },
          children: [
            t(`${data.ticker}  —  ${data.company}`, { bold: true, size: 18, color: C.blue_600 }),
            t('   |   Valuación de Empresa Pública', { size: 16, color: C.gray_500 }),
          ],
        })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({
          border: { top: { style: BorderStyle.SINGLE, size: 3, color: C.gray_100, space: 1 } },
          spacing: { before: 60 },
          tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_W }],
          children: [
            t('Datos: Yahoo Finance · No constituye asesoramiento de inversión.', { size: 14, color: C.gray_300, italics: true }),
            t('\t'),
            t('Pág. ', { size: 14, color: C.gray_300 }),
            new SimpleField('PAGE', { size: 14, color: C.gray_300 }),
          ],
        })] }),
      },
      children: [
        ...coverSection(data),
        sectionTitle('1.  Resumen ejecutivo'),
        new Paragraph({ spacing: { after: 160 }, children: [
          t(`${data.company} (${data.ticker}) opera en el sector ${data.sector} — ${data.industry}. ` +
            `Cotiza a ${fmtMx(data.forwardPE)} Forward P/E con un EV/EBITDA de ${fmtMx(data.evToEbitda)}, ` +
            `sobre una base de revenue de ${fmtBig(data.revenue)} (crecimiento ${fmtPct(data.revenueGrowth)} i.a.). ` +
            `El precio actual es ${data.currency} ${data.price.toFixed(2)}, con un rango 52 semanas de ` +
            `$${data.week52Low.toFixed(2)} – $${data.week52High.toFixed(2)}. ` +
            `El consenso de analistas es ${at(data)} con un target promedio de ` +
            `${data.analystTargets.mean ? '$' + data.analystTargets.mean.toFixed(2) : 'N/D'}.`,
            { size: 20 })
        ] }),
        spacer(80),
        ...financialsSection(data),
        sectionTitle('2b.  Evolución de precio'),
        new Paragraph({ spacing: { after: 120 }, children: [
          t('Precios de cierre mensual — últimos 24 meses.', { size: 17, italics: true, color: C.gray_500 })
        ] }),
        ...imgPara(img1, 900, 520, CONTENT_W, 'Gráfico 1 — Evolución de precio. Fuente: Yahoo Finance.'),
        spacer(120),
        sectionTitle('2c.  Retorno vs peer group (Forward P/E)'),
        ...imgPara(img2, 900, 460, CONTENT_W, 'Gráfico 2 — Comparativa Forward P/E vs peer group.'),
        spacer(120),
        ...peerSection(data),
        ...analystSection(data),
        new Paragraph({ spacing: { after: 0 }, children: [
          t('Este informe es de carácter exclusivamente informativo y no constituye asesoramiento de inversión. ' +
            'Los datos provienen de Yahoo Finance y pueden diferir de reportes auditados. ' +
            `Generado automáticamente el ${new Date().toLocaleDateString('es-AR')}.`,
            { size: 15, italics: true, color: C.gray_500 })
        ] }),
      ],
    }],
  })

  return Packer.toBuffer(doc)
}

function at(d: StockData) {
  const recMap: Record<string, string> = {
    strongBuy: 'Strong Buy', buy: 'Buy', hold: 'Hold', sell: 'Sell', strongSell: 'Strong Sell',
  }
  return d.analystTargets.recommendation
    ? (recMap[d.analystTargets.recommendation] || d.analystTargets.recommendation)
    : 'N/D'
}
