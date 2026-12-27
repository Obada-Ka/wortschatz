<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import BaseChoice from '@/components/BaseChoice.vue'
import EmptyState from '@/components/EmptyState.vue'
import type { UserEntry, UserWord } from '@/domain/userData'
import type { Auxiliary, GrammarCase, VerbTag } from '@/domain/vocab'
import { BackupPanel } from '@/features/backup'
import { AddWordForm, MyWordsList, filterMyWords, useMyWordsStore } from '@/features/myWords'
import type { Dictionary } from '@/features/myWords'
import {
  ArticleHero,
  ConnectorList,
  ExpressionList,
  ModalTable,
  NounList,
  VerbList,
  WordList,
  useVocabStore,
  useVocabView
} from '@/features/vocab'

type TabKey = 'my-words' | 'nouns' | 'verbs' | 'modals' | 'words' | 'expressions' | 'grammar'

/** `unit` names what the tab counts, for "Showing 3 of 52 connectors". */
const tabs: { key: TabKey; label: string; unit: string }[] = [
  { key: 'my-words', label: 'My words', unit: 'words you added' },
  { key: 'nouns', label: 'Nouns', unit: 'nouns' },
  { key: 'verbs', label: 'Verbs', unit: 'verbs' },
  { key: 'modals', label: 'Modal verbs', unit: 'modal verbs' },
  { key: 'words', label: 'Other words', unit: 'other words' },
  { key: 'expressions', label: 'Expressions', unit: 'expressions' },
  { key: 'grammar', label: 'Grammar', unit: 'connectors' }
]

const caseOptions: { value: GrammarCase | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'Akk', label: 'Akk' },
  { value: 'Dat', label: 'Dat' },
  { value: 'Gen', label: 'Gen' }
]
const takesOptions = caseOptions.filter((option) => option.value !== 'Gen')
const auxiliaryOptions: { value: Auxiliary | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'haben', label: 'haben' },
  { value: 'sein', label: 'sein' }
]
const tagOptions: { value: VerbTag | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'irregular', label: 'irregular' },
  { value: 'separable', label: 'separable' },
  { value: 'reflexive', label: 'reflexive' }
]

const route = useRoute()
const store = useVocabStore()
const {
  query,
  article,
  nounCase,
  auxiliary,
  tag,
  takes,
  nouns,
  verbs,
  modals,
  words,
  expressions,
  connectors,
  articleCounts,
  hasActiveFilters,
  reset
} = useVocabView()

const myWords = useMyWordsStore()
/** The learner's word being edited, or null while the form adds new words. */
const editing = ref<UserWord | null>(null)

onMounted(() => {
  void store.load()
  void myWords.load()
})

/** The built-in vocabulary, offered as suggestions when the learner adds a word. */
const dictionary = computed<Dictionary>(() => ({
  nouns: store.nouns,
  verbs: store.verbs,
  words: store.words,
  expressions: store.expressions
}))

const mine = computed(() => filterMyWords(myWords.words, query.value))

async function saveWord(entry: UserEntry, id?: string): Promise<void> {
  await myWords.save(entry, id)
  editing.value = null
}

function startEdit(word: UserWord): void {
  editing.value = word
  void nextTick(() => {
    // Optional call: not every environment implements scrollIntoView (e.g. the test DOM).
    document
      .getElementById('my-words-form')
      ?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  })
}

function removeWord(id: string): void {
  if (editing.value?.id === id) editing.value = null
  void myWords.remove(id)
}

function onImported(): void {
  void myWords.reload()
}

const tab = computed<TabKey>(() => {
  const param = route.params.tab
  return tabs.find((item) => item.key === param)?.key ?? 'nouns'
})

const totals = computed(() => ({
  'my-words': myWords.words.length,
  nouns: store.nouns.length,
  verbs: store.verbs.length,
  modals: store.modals.length,
  words: store.words.length,
  expressions: store.expressions.length,
  grammar: store.connectors.length
}))

const shown = computed(() => ({
  'my-words': mine.value.length,
  nouns: nouns.value.length,
  verbs: verbs.value.length,
  modals: modals.value.length,
  words: words.value.length,
  expressions: expressions.value.length,
  grammar: connectors.value.length
}))

const summary = computed(() => {
  const unit = tabs.find((item) => item.key === tab.value)?.unit ?? ''
  return `Showing ${shown.value[tab.value]} of ${totals.value[tab.value]} ${unit}`
})
</script>

<template>
  <main class="mx-auto max-w-[1100px] px-4 pb-24 sm:px-6">
    <div class="bg-paper/90 sticky top-0 z-10 -mx-4 px-4 pt-2 pb-3 backdrop-blur sm:-mx-6 sm:px-6">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <nav
          aria-label="Word types"
          class="border-line flex w-full gap-1 overflow-x-auto border-b lg:w-auto"
        >
          <RouterLink
            v-for="item in tabs"
            :key="item.key"
            :to="`/${item.key}`"
            class="shrink-0 border-b-2 px-2.5 py-2 text-sm whitespace-nowrap sm:px-3 sm:text-base"
            :class="
              tab === item.key
                ? 'border-ink font-semibold'
                : 'text-muted hover:text-ink border-transparent'
            "
            :aria-current="tab === item.key ? 'page' : undefined"
          >
            {{ item.label }}
            <span class="text-muted ml-1 text-xs sm:text-sm">{{ totals[item.key] }}</span>
          </RouterLink>
        </nav>
        <div class="min-w-[12rem] flex-1 sm:max-w-xs">
          <label for="search" class="sr-only">Search words, meanings and examples</label>
          <input
            id="search"
            v-model="query"
            type="search"
            placeholder="Search words, meanings, examples"
            class="border-line bg-surface text-ink placeholder:text-muted w-full rounded-full border px-4 py-2"
          />
        </div>
      </div>
    </div>

    <div v-if="store.status === 'error'" class="mt-6">
      <EmptyState
        title="The vocabulary could not be loaded"
        :hint="store.error ?? 'Please try again.'"
        action-label="Try again"
        @action="store.retry()"
      />
    </div>

    <div v-else-if="store.status !== 'ready'" class="mt-6 space-y-2" aria-busy="true">
      <div
        v-for="row in 6"
        :key="row"
        class="bg-line/60 h-14 rounded-lg motion-safe:animate-pulse"
      />
    </div>

    <div v-else class="mt-5 space-y-5">
      <ArticleHero v-if="tab === 'nouns'" v-model="article" :counts="articleCounts" />
      <div v-if="tab === 'nouns'">
        <BaseChoice v-model="nounCase" label="Case in example" :options="caseOptions" />
      </div>
      <div v-else-if="tab === 'verbs'" class="flex flex-wrap gap-x-6 gap-y-3">
        <BaseChoice v-model="auxiliary" label="Perfekt with" :options="auxiliaryOptions" />
        <BaseChoice v-model="tag" label="Type" :options="tagOptions" />
        <BaseChoice v-model="takes" label="Takes" :options="takesOptions" />
      </div>

      <p class="text-muted text-sm" aria-live="polite">{{ summary }}</p>

      <template v-if="tab === 'my-words'">
        <p class="text-muted max-w-prose text-sm">
          Your own list: words you met in class, at work or in a book. For nouns, guess der, die or
          das first. Everything is saved in this browser.
        </p>
        <div id="my-words-form" class="scroll-mt-4">
          <AddWordForm
            :dictionary="dictionary"
            :existing="myWords.words"
            :save="saveWord"
            :initial="editing ?? undefined"
            @cancel="editing = null"
          />
        </div>
        <MyWordsList v-if="mine.length > 0" :words="mine" @edit="startEdit" @remove="removeWord" />
        <EmptyState
          v-else-if="myWords.words.length === 0"
          title="No words yet"
          hint="Add the first word you met today."
        />
        <EmptyState
          v-else
          title="No words match"
          hint="Try a different spelling, or clear the search."
          action-label="Clear search"
          @action="reset"
        />
        <BackupPanel @imported="onImported" />
      </template>

      <template v-else-if="tab === 'nouns'">
        <NounList v-if="nouns.length > 0" :nouns="nouns" />
        <EmptyState
          v-else
          title="No nouns match"
          hint="Try a different spelling, or clear the filters."
          :action-label="hasActiveFilters ? 'Clear search and filters' : undefined"
          @action="reset"
        />
      </template>

      <template v-else-if="tab === 'verbs'">
        <p v-if="verbs.length > 0" class="text-muted max-w-prose text-sm">
          The Perfekt is the helper verb plus the participle. An amber edge marks verbs that use
          <b class="text-sein">sein</b>, usually movement or a change of state. Präteritum is shown
          for er/sie/es.
        </p>
        <VerbList v-if="verbs.length > 0" :verbs="verbs" />
        <EmptyState
          v-else
          title="No verbs match"
          hint="Try a different spelling, or clear the filters."
          :action-label="hasActiveFilters ? 'Clear search and filters' : undefined"
          @action="reset"
        />
      </template>

      <template v-else-if="tab === 'words'">
        <p v-if="words.length > 0" class="text-muted max-w-prose text-sm">
          Adjectives, adverbs, conjunctions and short phrases, each with an example and its English
          translation.
        </p>
        <WordList v-if="words.length > 0" :words="words" />
        <EmptyState
          v-else
          title="No words match"
          hint="Try a different spelling, or clear the search."
          :action-label="hasActiveFilters ? 'Clear search and filters' : undefined"
          @action="reset"
        />
      </template>

      <template v-else-if="tab === 'expressions'">
        <p v-if="expressions.length > 0" class="text-muted max-w-prose text-sm">
          Reusable sentence patterns. Each one has an example and its English translation; press
          play to hear the example spoken in German.
        </p>
        <ExpressionList v-if="expressions.length > 0" :expressions="expressions" />
        <EmptyState
          v-else
          title="No expressions match"
          hint="Try a different spelling, or clear the search."
          :action-label="hasActiveFilters ? 'Clear search and filters' : undefined"
          @action="reset"
        />
      </template>

      <template v-else-if="tab === 'grammar'">
        <p v-if="connectors.length > 0" class="text-muted max-w-prose text-sm">
          Konnektoren link clauses. Which group a connector belongs to decides where the conjugated
          verb goes; it is highlighted in every example.
        </p>
        <ConnectorList v-if="connectors.length > 0" :connectors="connectors" />
        <EmptyState
          v-else
          title="No connectors match"
          hint="Try a different spelling, or clear the search."
          :action-label="hasActiveFilters ? 'Clear search and filters' : undefined"
          @action="reset"
        />
      </template>

      <template v-else>
        <ModalTable v-if="modals.length > 0" :modals="modals" />
        <EmptyState
          v-else
          title="No modal verbs match"
          hint="Try a different spelling, or clear the search."
          :action-label="hasActiveFilters ? 'Clear search and filters' : undefined"
          @action="reset"
        />
      </template>
    </div>
  </main>
</template>
