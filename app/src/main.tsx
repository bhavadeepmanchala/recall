import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerPreloadRecovery } from './lib/preloadRecovery'
import './styles/global.css'

registerPreloadRecovery()

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Missing #root element in index.html.')
const root = createRoot(rootElement)

// App is loaded dynamically so a configuration error (for example a wrong
// VITE_DATA_SOURCE) shows on the page instead of leaving it blank.
import('./App')
  .then(({ default: App }) => {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
  .catch((error: unknown) => {
    root.render(
      <main role="alert" className="mx-auto flex min-h-dvh max-w-prose flex-col justify-center gap-3 px-4">
        <h1 className="font-title text-2xl">Recall couldn’t start</h1>
        <p className="text-muted">{error instanceof Error ? error.message : 'Check app/.env.local and reload.'}</p>
      </main>,
    )
  })
