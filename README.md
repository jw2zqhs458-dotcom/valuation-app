# Valuation App

Web app para generar informes de valuación de empresas públicas en tiempo real.

## Stack

- **Next.js 14** (App Router, TypeScript)
- **yahoo-finance2** — datos de precio, ratios y peers en tiempo real
- **docx** — generación de informes .docx server-side
- **chartjs-node-canvas** — gráficos PNG server-side para los informes
- **Chart.js** — gráficos interactivos en el browser
- **Tailwind CSS** — estilos

## Features

- Buscar cualquier ticker cotizante (NYSE, NASDAQ, BCBA vía ADRs, etc.)
- Vista de informe con métricas TTM, gráfico de precio 24M, consensus de analistas, peer group
- Descarga en **.docx** con el mismo diseño de los informes de MELI/PAM
- Peer group automático por industria (curado por sector)

---

## Setup local

```bash
# 1. Clonar / descomprimir el proyecto
cd valuation-app

# 2. Instalar dependencias
npm install

# 3. Variables de entorno (opcional — ver abajo)
cp .env.example .env.local

# 4. Correr en dev
npm run dev
# → http://localhost:3000
```

### Variables de entorno

Por defecto la app funciona sin variables de entorno. Si querés cachear las respuestas de Yahoo Finance para no agotar el rate limit en producción, podés conectar **Vercel KV**:

```env
# .env.local  (opcional)
KV_REST_API_URL=...
KV_REST_API_TOKEN=...
```

---

## Deploy en Vercel (recomendado)

1. Crear cuenta en [vercel.com](https://vercel.com) si no tenés
2. Instalar Vercel CLI:
   ```bash
   npm i -g vercel
   ```
3. Deploy:
   ```bash
   cd valuation-app
   vercel
   ```
   Seguir el wizard — Next.js se detecta automáticamente.

4. Para tener caché, en el dashboard de Vercel: **Storage → KV → Create** y linkear al proyecto.

> **Nota sobre PDF**: En Vercel la generación de PDF requiere LibreOffice, que no está disponible en el runtime serverless. Para exportar PDF, deployar en **Railway** o **Render** donde podés instalar LibreOffice en el build. El código ya tiene el bloque comentado en `/api/export/route.ts`.

---

## Deploy en Railway (con PDF)

```bash
# Dockerfile ya incluido
railway login
railway init
railway up
```

El `Dockerfile` instala LibreOffice y habilita la exportación PDF completa.

---

## Estructura del proyecto

```
src/
├── app/
│   ├── page.tsx                  # Home — buscador de tickers
│   ├── report/[ticker]/page.tsx  # Vista del informe
│   ├── api/
│   │   ├── analyze/route.ts      # GET ?ticker=MELI → StockData JSON
│   │   └── export/route.ts       # POST { ticker } → .docx download
│   └── globals.css
├── components/
│   ├── MetricCard.tsx            # Tarjeta de métrica individual
│   ├── PeerTable.tsx             # Tabla comparativa de pares
│   ├── AnalystBar.tsx            # Barra visual de price targets
│   ├── PriceChart.tsx            # Gráfico de precio (Chart.js client)
│   └── ExportButton.tsx          # Botón de descarga DOCX
└── lib/
    ├── fetchStock.ts             # Yahoo Finance wrapper + peer fetcher
    ├── charts.ts                 # Generación de PNGs server-side
    └── docxGen.ts                # Generación del .docx (template report)
```

---

## Agregar más pares por sector

En `src/lib/fetchStock.ts`, el objeto `PEER_MAP` mapea palabras clave de industria a listas de tickers. Para agregar un sector nuevo:

```ts
'Oil Gas E&P Argentina': ['PAM', 'VIST', 'YPF', 'CEPU', 'TGS'],
```

## Personalizar el template del informe

El diseño del `.docx` está en `src/lib/docxGen.ts`. Usa la misma paleta de colores y estructura que los informes de MELI/PAM generados anteriormente. Para cambiar colores, secciones o el disclaimer, editar ese archivo.

---

## Limitaciones conocidas

- **Yahoo Finance rate limits**: usar el servidor con moderación en producción. Con Vercel KV el caché dura 1 hora por ticker.
- **Tickers argentinos**: los ADRs (PAM, GGAL, MELI, etc.) funcionan directamente. Para tickers de BCBA usar el sufijo `.BA` (ej: `GGAL.BA`).
- **PDF en Vercel**: el export en Vercel genera `.docx`. Para PDF, usar Railway/Render con LibreOffice instalado.
