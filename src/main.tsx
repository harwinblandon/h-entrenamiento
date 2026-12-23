import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { APP_NAME, TAGLINE } from './brand'
import { App } from './ui/App'
import { requestPersistentStorage } from './db/storage'
import { applyFont, initTheme, storedFont } from './ui/appearance'
import './styles.css'

document.title = `${APP_NAME} · ${TAGLINE}`
applyFont(storedFont())
initTheme()
void requestPersistentStorage()

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
