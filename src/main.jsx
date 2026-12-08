import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Latin faces from fontsource; the Japanese glyphs come from a generated subset (see src/index.css).
import '@fontsource/shippori-mincho-b1/latin-400.css'
import '@fontsource/shippori-mincho-b1/latin-500.css'
import '@fontsource/shippori-mincho-b1/latin-600.css'
import '@fontsource/shippori-mincho-b1/latin-ext-400.css'
import '@fontsource/shippori-mincho-b1/latin-ext-500.css'
import '@fontsource-variable/archivo/wdth.css'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
