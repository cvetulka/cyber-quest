// Must stay the FIRST import: in showcase mode it swaps localStorage for an in-memory demo profile before any store
// module (imported via ./App) reads it. ESM imports are hoisted, so this cannot be a check in the module body.
import './showcase/boot'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/nunito/latin-700.css'
import '@fontsource/nunito/latin-800.css'
import '@fontsource/nunito/latin-900.css'
import '@fontsource/nunito/cyrillic-700.css'
import '@fontsource/nunito/cyrillic-800.css'
import '@fontsource/nunito/cyrillic-900.css'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.DEV) void import('./dev/shortcuts').then((m) => m.installDevShortcuts())
