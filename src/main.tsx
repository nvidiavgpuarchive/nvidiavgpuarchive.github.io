import { Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n/setup'
import './styles/app.scss'
import App from './App.tsx'

// Suspense: the first render waits for the chosen language to load.
createRoot(document.getElementById('root')!).render(
  <Suspense fallback={null}>
    <App />
  </Suspense>,
)
