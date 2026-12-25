import { Link, useRouteError } from 'react-router'
import { isChunkLoadError } from '../../lib/preloadRecovery'
import { Button, buttonClasses, Logo, MiniCurve } from '../ui'

export function RouteError() {
  const error = useRouteError()
  const chunkError = isChunkLoadError(error)

  const heading = chunkError ? 'This page couldn’t load' : 'Something went wrong'
  const detail = chunkError
    ? 'A newer version of Recall may have been deployed. Reload to load the latest files.'
    : 'An unexpected error occurred while loading this page. Reloading usually fixes it.'

  return (
    <main className="mx-auto flex min-h-dvh max-w-landing flex-col justify-between px-4 py-10 sm:px-8">
      <title>{`${heading} · Recall`}</title>
      <Link to="/" className="inline-flex w-fit items-center gap-2 rounded-input font-title text-lg text-text">
        <Logo />
        Recall
      </Link>
      <section className="my-auto flex max-w-xl flex-col items-start gap-6 py-12">
        <MiniCurve />
        <div className="flex flex-col gap-2">
          <h1 className="font-title text-3xl sm:text-[2.75rem]">{heading}</h1>
          <p className="max-w-prose text-muted">{detail}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={() => window.location.reload()}>
            Reload
          </Button>
          <Link to="/" className={buttonClasses('secondary')}>
            Back to home
          </Link>
        </div>
      </section>
      <p className="text-xs text-muted">Recall · spaced revision for DSA problems</p>
    </main>
  )
}
