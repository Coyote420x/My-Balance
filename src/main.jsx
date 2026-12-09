import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import SmoothScrollProvider from './components/SmoothScrollProvider.jsx'
import { initButtonHaptics } from './lib/haptics'
import { initMagicBento } from './lib/magicBento'

const lazyWithRetry = (importer) =>
  lazy(() =>
    importer().catch((err) => {
      try {
        const key = 'mb_chunk_reload'
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1')
          window.location.reload()
          return new Promise(() => {})
        }
      } catch {
        // ignore
      }
      throw err
    })
  )

const PublicCatalogView = lazyWithRetry(() => import('./components/PublicCatalogView.jsx'))

const catalogSlug =
  typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('catalogo')
    : null

if (!catalogSlug) {
  initButtonHaptics()
  initMagicBento()
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {catalogSlug ? (
      <Suspense
        fallback={
          <div
            style={{
              minHeight: '100dvh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#080c17',
              color: '#f8fafc',
              fontFamily: 'system-ui, -apple-system, sans-serif',
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            Cargando catálogo...
          </div>
        }
      >
        <PublicCatalogView slug={catalogSlug} />
      </Suspense>
    ) : (
      <SmoothScrollProvider>
        <App />
      </SmoothScrollProvider>
    )}
  </StrictMode>,
)
