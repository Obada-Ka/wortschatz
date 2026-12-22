import { requestPersistentStorage } from './persistence'

afterEach(() => {
  vi.unstubAllGlobals()
})

const stubStorage = (persisted: boolean, persist: boolean): void => {
  vi.stubGlobal('navigator', {
    storage: {
      persisted: () => Promise.resolve(persisted),
      persist: () => Promise.resolve(persist)
    }
  })
}

describe('requestPersistentStorage', () => {
  it('reports unsupported when the browser has no storage manager', async () => {
    vi.stubGlobal('navigator', {})
    expect(await requestPersistentStorage()).toBe('unsupported')
  })

  it('does not ask again when storage is already persistent', async () => {
    stubStorage(true, false)
    expect(await requestPersistentStorage()).toBe('granted')
  })

  it('reports what the browser decided', async () => {
    stubStorage(false, true)
    expect(await requestPersistentStorage()).toBe('granted')
    stubStorage(false, false)
    expect(await requestPersistentStorage()).toBe('denied')
  })
})
