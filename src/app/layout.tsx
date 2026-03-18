import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Valuation App — Análisis de empresas públicas',
  description: 'Generá informes de valuación profesionales para cualquier empresa cotizante',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <header className="border-b border-gray-200 bg-white sticky top-0 z-40">
          <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="1" y="9" width="3" height="6" rx="1" fill="white"/>
                  <rect x="6" y="5" width="3" height="10" rx="1" fill="white"/>
                  <rect x="11" y="1" width="3" height="14" rx="1" fill="white"/>
                </svg>
              </div>
              <span className="font-semibold text-gray-900 text-sm">Valuation App</span>
            </div>
            <span className="text-xs text-gray-400">Datos: Yahoo Finance · Informes en PDF y DOCX</span>
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-6 py-10">
          {children}
        </main>
      </body>
    </html>
  )
}
