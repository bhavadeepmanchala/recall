import { Analytics, type BeforeSendEvent } from '@vercel/analytics/react'
import { MotionConfig } from 'framer-motion'
import { createBrowserRouter, createHashRouter, RouterProvider } from 'react-router'
import { routes } from './routes'

// The self-contained preview build can be opened from any folder, so it uses
// hash URLs. Normal builds use clean URLs.
const createRouter = import.meta.env.MODE === 'preview' ? createHashRouter : createBrowserRouter
const router = createRouter(routes)

function stripQueryAndHash(event: BeforeSendEvent): BeforeSendEvent {
  return { ...event, url: event.url.split(/[?#]/, 1)[0] ?? '/' }
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
      <Analytics beforeSend={stripQueryAndHash} />
    </MotionConfig>
  )
}
