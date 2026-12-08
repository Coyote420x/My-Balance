import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import SmoothScrollProvider from './components/SmoothScrollProvider.jsx'
import { initButtonHaptics } from './lib/haptics'
import { initMagicBento } from './lib/magicBento'

const PublicCatalogView = lazy(() => import('./components/PublicCatalogView.jsx'))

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
      <Suspense fallback={null}>
        <PublicCatalogView slug={catalogSlug} />
      </Suspense>
    ) : (
      <SmoothScrollProvider>
        <App />
      </SmoothScrollProvider>
    )}
  </StrictMode>,
)
