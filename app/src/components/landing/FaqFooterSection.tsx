import { useState } from 'react'
import { externalLinkProps, repoLink, REPO_URL } from '../../config'
import { cn } from '../../lib/cn'
import { Logo } from '../ui'

const FAQS = [
  {
    question: 'Do I need an account?',
    answer:
      'No. Recall runs in demo mode right in your browser with 40 sample problems and no sign-up. You only need an account if you connect your own Supabase backend to sync across devices.',
  },
  {
    question: 'Where is my data?',
    answer:
      'In demo mode, data stays in memory for your current session and resets on reload (or from Settings). In Supabase mode, your problems and review logs sit in your own Postgres tables under row-level security.',
  },
  {
    question: 'Does Recall host problem statements?',
    answer:
      'No. Recall stores problem titles, links back to the platform, topics, difficulty, your own short notes, and your review schedule.',
  },
  {
    question: 'Which platforms work?',
    answer:
      'LeetCode, Codeforces, CodeChef, GeeksforGeeks, HackerRank, and any other URL or platform under Other.',
  },
  {
    question: 'How does the scheduler work?',
    answer:
      'It uses a transparent SM-2-style scheduler. How did it feel (Struggled / Okay / Smooth) sets your first gap to 1, 2, or 4 days. Ratings (Again, Hard, Good, Easy) adjust your ease factor (floor 1.30) and compute the next interval up to 365 days using local calendar dates.',
  },
  {
    question: 'Is it free?',
    answer: 'Yes. Recall is open source under the MIT licence, with no paid tiers or tracking.',
  },
  {
    question: 'What is not built yet?',
    answer:
      'The Manifest V3 browser extension, automated platform importers (Codeforces), CSV import/export, NeetCode 150 and Striver A2Z sheets, keyboard shortcuts on Today, theme toggle, and reminders are open starter issues.',
  },
] as const

/**
 * Tidewell-style scripted Q&A chat paired with a plain footer:
 * Real keyboard-focusable buttons with `aria-pressed` update the `aria-live` answer panel.
 */
export default function FaqFooterSection() {
  const [selected, setSelected] = useState(0)
  const current = FAQS[selected] ?? FAQS[0]

  return (
    <>
      <div className="py-20 sm:py-24">
        <div className="mx-auto grid max-w-landing items-start gap-10 px-4 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <h2 id="faq-title" className="font-title text-2xl text-balance sm:text-3xl">
                Questions
              </h2>
              <p className="text-sm text-muted">Tap a question to read how Recall stores data and schedules reviews.</p>
            </div>

            <div role="group" aria-label="Frequently asked questions" className="flex flex-col gap-2">
              {FAQS.map((item, idx) => {
                const active = idx === selected
                return (
                  <button
                    key={item.question}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelected(idx)}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-card border px-4 py-3 text-left text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-highlight',
                      active
                        ? 'border-highlight/60 bg-highlight-soft font-medium text-highlight'
                        : 'border-line bg-surface text-text hover:border-text',
                    )}
                  >
                    <span>{item.question}</span>
                    <span aria-hidden="true" className="tabular text-xs opacity-60">
                      {`0${idx + 1}`}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <section
            aria-label="Answer"
            aria-live="polite"
            className="flex min-h-[19rem] flex-col justify-between gap-6 rounded-card border border-line bg-surface p-5 sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-line pb-4">
              <div className="flex items-center gap-2.5">
                <span className="grid size-7 place-items-center rounded-pill bg-highlight text-xs font-bold text-highlight-ink">
                  R
                </span>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-text">Recall guide</span>
                  <span className="text-xs text-muted">Scripted answers · no network</span>
                </div>
              </div>
              <span className="tabular text-xs text-muted">{`0${selected + 1} / 0${FAQS.length}`}</span>
            </div>

            <div className="flex flex-col gap-3">
              <div className="self-end rounded-card rounded-br-input bg-highlight px-4 py-2.5 text-sm font-medium text-highlight-ink">
                {current.question}
              </div>
              <div className="max-w-prose self-start rounded-card rounded-bl-input border border-line bg-surface-2 px-4 py-3 text-sm leading-relaxed text-text">
                {current.answer}
              </div>
            </div>

            <p className="border-t border-line pt-4 text-xs text-muted">
              More questions? Open an issue or read{' '}
              <a href={repoLink('blob/main/docs/PRD.md')} {...externalLinkProps()} className="text-text underline underline-offset-4 hover:text-highlight">
                docs/PRD.md
              </a>
              .
            </p>
          </section>
        </div>
      </div>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-landing flex-col gap-6 px-4 py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-2 font-title text-lg text-text">
            <Logo />
            Recall
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li>
              <a href={REPO_URL} {...externalLinkProps()} className="rounded-input hover:text-text">
                GitHub
              </a>
            </li>
            <li>
              <a href={repoLink('blob/main/LICENSE')} {...externalLinkProps()} className="rounded-input hover:text-text">
                MIT license
              </a>
            </li>
            <li>
              <a href={repoLink('blob/main/CONTRIBUTING.md')} {...externalLinkProps()} className="rounded-input hover:text-text">
                Contributing
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </>
  )
}
