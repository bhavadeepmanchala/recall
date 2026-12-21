import { Link } from 'react-router'
import { buttonClasses, Logo, MiniCurve } from '../components/ui'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-landing flex-col justify-between px-4 py-10 sm:px-8">
      <title>Page not found · Recall</title>
      <Link to="/" className="inline-flex w-fit items-center gap-2 rounded-input font-title text-lg text-text">
        <Logo />
        Recall
      </Link>
      <section className="my-auto flex max-w-xl flex-col items-start gap-6 py-12">
        <MiniCurve />
        <div className="flex flex-col gap-2">
          <p className="tabular text-sm text-muted">404</p>
          <h1 className="font-title text-3xl sm:text-[2.75rem]">This page doesn’t exist</h1>
          <p className="max-w-prose text-muted">Check the address, or go back to your review queue.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/today" className={buttonClasses('primary')}>
            Open Today
          </Link>
          <Link to="/" className={buttonClasses('secondary')}>
            Back to home
          </Link>
        </div>
      </section>
      <p className="text-xs text-muted">Recall · spaced revision for DSA problems</p>
    </main>
  )
}
