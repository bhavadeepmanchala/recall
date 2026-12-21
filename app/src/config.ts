/**
 * Public repository settings.
 */

/** The project's GitHub repository. */
export const REPO_URL = 'https://github.com/bhavadeepmanchala/recall'

/** Local repository root folder name shown in contributor quick-start commands. */
export const REPO_FOLDER = 'recall'

/** A page inside the repository. */
export function repoLink(path: string): string {
  return `${REPO_URL}/${path.replace(/^\/+/, '')}`
}

/** New-tab attributes for external repository links. */
export function externalLinkProps(): { target: '_blank'; rel: string } {
  return { target: '_blank', rel: 'noreferrer' }
}
