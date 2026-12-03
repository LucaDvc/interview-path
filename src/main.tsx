import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { applyAppearance } from './lib/appearance'
import { initSync } from './lib/sync'
import './index.css'

applyAppearance()
registerSW({ immediate: true })
initSync()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
