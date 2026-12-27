import { mount } from '@vue/test-utils'
import type { DOMWrapper, VueWrapper } from '@vue/test-utils'

import { USER_DATA_KEY } from '@/lib/storage'

import BackupPanel from './BackupPanel.vue'

const backupFile = {
  app: 'wortschatz',
  version: 1,
  exportedAt: '2026-12-23T10:00:00.000Z',
  words: [
    {
      id: '00000000-0000-4000-8000-000000000001',
      createdAt: '2026-12-23T10:00:00.000Z',
      updatedAt: '2026-12-23T10:00:00.000Z',
      entry: {
        kind: 'word',
        data: {
          word: 'fröhlich',
          meaning: 'cheerful',
          example: 'Die Kinder sind fröhlich.'
        }
      }
    }
  ]
}

function button(wrapper: VueWrapper, label: string): DOMWrapper<HTMLButtonElement> {
  const found = wrapper.findAll('button').find((candidate) => candidate.text().includes(label))
  if (found === undefined) throw new Error(`No button "${label}"`)
  return found
}

async function chooseFile(wrapper: VueWrapper, file: File): Promise<void> {
  const input = wrapper.get('input[type="file"]')
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  await input.trigger('change')
}

beforeEach(() => {
  localStorage.removeItem(USER_DATA_KEY)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('BackupPanel', () => {
  it('downloads a dated backup file', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:backup')
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const wrapper = mount(BackupPanel)

    await button(wrapper, 'Export backup').trigger('click')

    await vi.waitFor(() => expect(wrapper.text()).toContain('Backup saved with 0 words.'))
    expect(click).toHaveBeenCalledTimes(1)
    const link = click.mock.contexts.at(0) as HTMLAnchorElement
    expect(link.download).toMatch(/^wortschatz-backup-\d{4}-\d{2}-\d{2}\.json$/)
    wrapper.unmount()
  })

  it('imports a backup and says what changed', async () => {
    const wrapper = mount(BackupPanel)
    const file = new File([JSON.stringify(backupFile)], 'backup.json', {
      type: 'application/json'
    })

    await chooseFile(wrapper, file)

    await vi.waitFor(() =>
      expect(wrapper.text()).toContain('Backup imported: 1 new, 0 updated, 0 unchanged.')
    )
    const saved: unknown = JSON.parse(localStorage.getItem(USER_DATA_KEY) ?? 'null')
    expect(saved).toMatchObject({ version: 1, words: [{ id: backupFile.words[0]?.id }] })
    wrapper.unmount()
  })

  it('explains when a file is not a Wortschatz backup', async () => {
    const wrapper = mount(BackupPanel)

    await chooseFile(wrapper, new File(['just some notes'], 'notes.txt'))

    await vi.waitFor(() =>
      expect(wrapper.text()).toContain('This file is not a Wortschatz backup.')
    )
    expect(localStorage.getItem(USER_DATA_KEY)).toBeNull()
    wrapper.unmount()
  })
})
