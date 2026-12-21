import { MockRepository, type MockRepositoryOptions } from '../data/mockRepository'

/**
 * Holder for a per-test repository. Use with:
 *   vi.mock('../data', async (importOriginal) => (await import('../test/freshRepository')).mockDataModule(await importOriginal()))
 * then call `useFreshRepository()` in beforeEach.
 */
const holder: { current: unknown } = { current: null }

export function mockDataModule<T extends object>(original: T): T {
  return {
    ...original,
    get repository() {
      return holder.current
    },
  }
}

export function useFreshRepository(options: MockRepositoryOptions = {}): MockRepository {
  const repository = new MockRepository(options)
  holder.current = repository
  return repository
}
