import ReactDOM from 'react-dom/client'

import App from './App.tsx'
import './globals.css'

// Register service worker (push notifications + offline caching, public/sw.js).
// BASE_URL is '/cafe' without a trailing slash (vite.config base), so
// `${BASE_URL}sw.js` would be '/cafesw.js' – which nginx answers with the SPA
// HTML and the registration fails. Normalize to '/cafe/'.
if ('serviceWorker' in navigator) {
  const swBase = import.meta.env.BASE_URL.replace(/\/?$/, '/')
  navigator.serviceWorker
    .register(`${swBase}sw.js`, { scope: swBase })
    .catch((error) => console.warn('Service worker registration failed', error))
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
