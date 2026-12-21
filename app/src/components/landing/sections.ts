export const LANDING_SECTIONS = [
  { id: 'the-curve', label: 'The curve' },
  { id: 'sheets', label: 'Sheets' },
  { id: 'extension', label: 'Extension' },
  { id: 'contribute', label: 'Contribute' },
] as const

export type SectionId = (typeof LANDING_SECTIONS)[number]['id']

/**
 * Scrolls to a section. Section links are buttons, not `#id` links, because
 * the preview build uses the URL hash for routing. Focus moves to the section
 * for keyboard and screen reader users.
 */
export function scrollToSection(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
  target.focus({ preventScroll: true })
}
