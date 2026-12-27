import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'

import App from '@/App.vue'
import { USER_DATA_KEY } from '@/lib/storage'
import { routes } from '@/router'

async function mountAt(path: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(App, { global: { plugins: [pinia, router] }, attachTo: document.body })
  await flushPromises()
  return { wrapper, router }
}

describe('VocabPage', () => {
  it('redirects the root to the nouns tab and lists every noun', async () => {
    const { wrapper, router } = await mountAt('/')
    expect(router.currentRoute.value.path).toBe('/nouns')
    expect(wrapper.text()).toContain('Showing 347 of 347 nouns')
    wrapper.unmount()
  })

  it('filters nouns by article when a big article button is pressed', async () => {
    const { wrapper } = await mountAt('/nouns')
    const buttons = wrapper.findAll('button[aria-pressed]')
    const der = buttons.find((button) => button.text().startsWith('der'))
    expect(der).toBeDefined()
    await der?.trigger('click')
    expect(wrapper.text()).toMatch(/Showing \d+ of 347 nouns/)
    expect(wrapper.text()).not.toContain('Showing 347 of 347')
    expect(wrapper.text()).toContain('Masculine')
    wrapper.unmount()
  })

  it('finds words regardless of umlauts and shows an empty state with a way out', async () => {
    const { wrapper } = await mountAt('/nouns')
    const input = wrapper.get('input[type="search"]')

    await input.setValue('prufung')
    expect(wrapper.text()).toContain('Prüfung')

    await input.setValue('zzzz')
    expect(wrapper.text()).toContain('No nouns match')
    const clear = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Clear search and filters')
    expect(clear).toBeDefined()
    await clear?.trigger('click')
    expect(wrapper.text()).toContain('Showing 347 of 347 nouns')
    wrapper.unmount()
  })

  it('renders verbs and filters them by auxiliary', async () => {
    const { wrapper } = await mountAt('/verbs')
    expect(wrapper.text()).toContain('Showing 212 of 212 verbs')
    const sein = wrapper.findAll('button[aria-pressed]').find((button) => button.text() === 'sein')
    await sein?.trigger('click')
    expect(wrapper.text()).not.toContain('Showing 212 of 212')
    expect(wrapper.text()).toContain('fliegen')
    wrapper.unmount()
  })

  it('renders the modal verb table', async () => {
    const { wrapper } = await mountAt('/modals')
    expect(wrapper.findAll('tbody tr')).toHaveLength(7)
    wrapper.unmount()
  })

  it('shows English translations under the examples', async () => {
    const { wrapper } = await mountAt('/nouns')
    expect(wrapper.text()).toContain('In autumn I started my studies.')
    wrapper.unmount()
  })

  it('lists other words with their translations', async () => {
    const { wrapper } = await mountAt('/words')
    expect(wrapper.text()).toContain('Showing 65 of 65 other words')
    expect(wrapper.text()).toContain('fröhlich')
    expect(wrapper.text()).toContain('The children are very cheerful today.')
    wrapper.unmount()
  })

  it('numbers every entry and restarts the numbers after filtering', async () => {
    const { wrapper } = await mountAt('/expressions')
    const items = wrapper.findAll('li')
    expect(items.at(0)?.text()).toMatch(/^1\./)
    expect(items.at(97)?.text()).toMatch(/^98\./)

    await wrapper.get('input[type="search"]').setValue('practise every day')
    expect(wrapper.findAll('li').at(1)?.text()).toMatch(/^2\./)
    wrapper.unmount()
  })

  it('lists expressions and searches their translations', async () => {
    const { wrapper } = await mountAt('/expressions')
    expect(wrapper.text()).toContain('Showing 98 of 98 expressions')
    expect(wrapper.text()).toContain('Will man …, muss man …')

    await wrapper.get('input[type="search"]').setValue('practise every day')
    expect(wrapper.text()).toContain('Showing 2 of 98 expressions')
    wrapper.unmount()
  })

  it('lists connectors by group with both word orders for group 3', async () => {
    const { wrapper } = await mountAt('/grammar')
    const text = wrapper.text()
    expect(text).toContain('Showing 52 of 52 connectors')
    for (const title of [
      'Gruppe 1 · Position 0',
      'Gruppe 2 · Position 1',
      'Gruppe 3 · Verb am Ende',
      'Zweiteilige Konnektoren'
    ]) {
      expect(text).toContain(title)
    }
    expect(text).toContain('Weil ich krank bin, bleibe ich zu Hause.')
    expect(text).toContain('Because I am ill, I am staying at home.')
    expect(wrapper.findAll('strong').map((verb) => verb.text())).toContain('bleibe')
    wrapper.unmount()
  })

  it('searches connectors by word, meaning and example', async () => {
    const { wrapper } = await mountAt('/grammar')
    await wrapper.get('input[type="search"]').setValue('obwohl')
    expect(wrapper.text()).toContain('Showing 1 of 52 connectors')
    expect(wrapper.text()).toContain('Obwohl es regnet, geht er spazieren.')
    expect(wrapper.text()).not.toContain('Gruppe 1 · Position 0')
    wrapper.unmount()
  })
  it('adds a word to My words after guessing its article', async () => {
    localStorage.removeItem(USER_DATA_KEY)
    const { wrapper } = await mountAt('/my-words')
    expect(wrapper.text()).toContain('No words yet')
    expect(wrapper.text()).toContain('Your data')

    await wrapper.get('input[id$="-headword"]').setValue('Rechnung')
    await wrapper.get('form').trigger('submit')
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'die')
      ?.trigger('click')
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')

    await vi.waitFor(() => expect(wrapper.text()).toContain('Showing 1 of 1 words you added'))
    expect(wrapper.text()).toContain('Saved: die Rechnung.')
    expect(wrapper.text()).toContain('Plural: Rechnungen')
    wrapper.unmount()
  })
})
