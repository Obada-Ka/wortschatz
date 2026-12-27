<script setup lang="ts">
import { computed, reactive, ref, useId, watch } from 'vue'

import BaseChoice from '@/components/BaseChoice.vue'
import type { UserEntry, UserWord } from '@/domain/userData'
import type { Article, Auxiliary } from '@/domain/vocab'

import { HEADWORD_LABEL, HEADWORD_PLACEHOLDER, KIND_OPTIONS } from '../constants'
import {
  displayName,
  entryKey,
  findExact,
  findSuggestions,
  headwordOf,
  wordKey
} from '../dictionary'
import type { Dictionary, EntryKind } from '../dictionary'
import { buildEntry, draftFromEntry, emptyDraft } from '../draft'
import type { Draft, TextField } from '../draft'

import ArticleGuess from './ArticleGuess.vue'

const props = withDefaults(
  defineProps<{
    dictionary: Dictionary
    /** The learner's words, to warn before the same word is added twice. */
    existing: readonly UserWord[]
    /** Saves the entry. With `initial`, the form edits that word instead of adding one. */
    save: (entry: UserEntry, id?: string) => Promise<void>
    initial?: UserWord
  }>(),
  { initial: undefined }
)
const emit = defineEmits<{ cancel: [] }>()

type Step = 'word' | 'guess' | 'details'

interface FieldConfig {
  key: TextField
  label: string
  optional?: boolean
  german?: boolean
}

const FIELDS: Record<EntryKind, FieldConfig[]> = {
  noun: [
    { key: 'headword', label: 'Noun', german: true },
    { key: 'plural', label: 'Plural', optional: true, german: true },
    { key: 'meaning', label: 'Meaning' },
    { key: 'example', label: 'Example sentence', german: true },
    { key: 'translation', label: 'English translation', optional: true }
  ],
  verb: [
    { key: 'headword', label: 'Infinitive', german: true },
    { key: 'ich', label: 'ich form (Präsens)', german: true },
    { key: 'er', label: 'er/sie/es form (Präsens)', german: true },
    { key: 'preterite', label: 'Präteritum (er/sie/es)', german: true },
    { key: 'participle', label: 'Partizip II', german: true },
    { key: 'meaning', label: 'Meaning' },
    { key: 'example', label: 'Example sentence', german: true },
    { key: 'translation', label: 'English translation', optional: true }
  ],
  word: [
    { key: 'headword', label: 'Word or short phrase', german: true },
    { key: 'meaning', label: 'Meaning' },
    { key: 'example', label: 'Example sentence', german: true },
    { key: 'translation', label: 'English translation', optional: true }
  ],
  expression: [
    { key: 'headword', label: 'Expression', german: true },
    { key: 'meaning', label: 'Meaning or how it is used' },
    { key: 'example', label: 'Example sentence', german: true },
    { key: 'translation', label: 'English translation' }
  ]
}

const articleOptions: readonly { value: Article | ''; label: string }[] = [
  { value: 'der', label: 'der' },
  { value: 'die', label: 'die' },
  { value: 'das', label: 'das' }
]
const auxiliaryOptions: readonly { value: Auxiliary; label: string }[] = [
  { value: 'haben', label: 'haben' },
  { value: 'sein', label: 'sein' }
]

const uid = useId()
const kind = ref<EntryKind>('noun')
const draft = reactive<Draft>(emptyDraft())
const step = ref<Step>('word')
const match = ref<UserEntry | undefined>()
const errors = ref<string[]>([])
const saving = ref(false)
const lastSaved = ref<string | null>(null)

const editing = computed(() => props.initial !== undefined)

function startFrom(initial: UserWord | undefined): void {
  kind.value = initial?.entry.kind ?? 'noun'
  Object.assign(draft, initial === undefined ? emptyDraft() : draftFromEntry(initial.entry))
  step.value = initial === undefined ? 'word' : 'details'
  match.value = undefined
  errors.value = []
}
watch(() => props.initial, startFrom, { immediate: true })

const suggestions = computed(() =>
  step.value === 'word' ? findSuggestions(props.dictionary, kind.value, draft.headword) : []
)

const guessAnswer = computed(() =>
  match.value?.kind === 'noun' ? match.value.data.article : undefined
)

const duplicate = computed(() => {
  const key = wordKey(kind.value, draft.headword, draft.article)
  return props.existing.some(
    (word) => word.id !== props.initial?.id && entryKey(word.entry) === key
  )
})

function changeKind(value: EntryKind): void {
  kind.value = value
  match.value = undefined
  errors.value = []
}

function pick(entry: UserEntry): void {
  match.value = entry
  draft.headword = headwordOf(entry)
  next()
}

/** From typing the word to the next step, filling in what the vocabulary knows. */
function next(): void {
  if (draft.headword.trim() === '') {
    errors.value = ['Please type a word first.']
    return
  }
  errors.value = []
  match.value ??= findExact(props.dictionary, kind.value, draft.headword)
  if (match.value !== undefined) Object.assign(draft, draftFromEntry(match.value))
  // The learner guesses the article before seeing it.
  draft.article = ''
  step.value = kind.value === 'noun' ? 'guess' : 'details'
}

function back(): void {
  step.value = 'word'
  match.value = undefined
  errors.value = []
}

async function submit(): Promise<void> {
  const result = buildEntry(kind.value, draft)
  if (!result.ok) {
    errors.value = result.errors
    return
  }
  if (duplicate.value) return
  saving.value = true
  errors.value = []
  try {
    await props.save(result.entry, props.initial?.id)
    lastSaved.value = `Saved: ${displayName(result.entry)}.`
    if (!editing.value) startFrom(undefined)
  } catch (cause) {
    errors.value = [cause instanceof Error ? cause.message : 'Could not save. Please try again.']
  } finally {
    saving.value = false
  }
}

function onSubmit(): void {
  if (step.value === 'word') next()
  else if (step.value === 'guess') {
    if (draft.article !== '') step.value = 'details'
  } else void submit()
}
</script>

<template>
  <form
    class="border-line bg-surface flex flex-col gap-4 rounded-lg border px-5 py-5"
    novalidate
    @submit.prevent="onSubmit"
  >
    <h2 class="text-lg font-semibold">{{ editing ? 'Edit word' : 'Add a word' }}</h2>

    <template v-if="step === 'word'">
      <BaseChoice
        :model-value="kind"
        label="Type"
        :options="KIND_OPTIONS"
        @update:model-value="changeKind"
      />
      <div class="flex flex-col gap-1">
        <label :for="`${uid}-headword`" class="text-sm font-medium">{{
          HEADWORD_LABEL[kind]
        }}</label>
        <input
          :id="`${uid}-headword`"
          v-model="draft.headword"
          type="text"
          lang="de"
          autocomplete="off"
          :placeholder="HEADWORD_PLACEHOLDER[kind]"
          class="border-line bg-paper text-ink placeholder:text-muted w-full rounded-lg border px-3 py-2"
        />
      </div>
      <div v-if="suggestions.length > 0" class="flex flex-wrap items-center gap-2">
        <span class="text-muted text-sm">From the vocabulary:</span>
        <button
          v-for="entry in suggestions"
          :key="entryKey(entry)"
          type="button"
          class="border-line bg-paper text-ink hover:border-ink rounded-full border px-3 py-1 text-sm"
          lang="de"
          @click="pick(entry)"
        >
          {{ displayName(entry) }}
        </button>
      </div>
      <div>
        <button
          type="submit"
          class="bg-ink text-paper rounded-full px-5 py-2 text-sm font-semibold disabled:opacity-50"
          :disabled="draft.headword.trim() === ''"
        >
          Next
        </button>
      </div>
    </template>

    <template v-else-if="step === 'guess'">
      <ArticleGuess :word="draft.headword" :answer="guessAnswer" @choose="draft.article = $event" />
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="border-line bg-paper text-ink hover:border-ink rounded-full border px-5 py-2 text-sm"
          @click="back"
        >
          Back
        </button>
        <button
          type="submit"
          class="bg-ink text-paper rounded-full px-5 py-2 text-sm font-semibold disabled:opacity-50"
          :disabled="draft.article === ''"
        >
          Continue
        </button>
      </div>
    </template>

    <template v-else>
      <BaseChoice
        v-if="kind === 'noun'"
        v-model="draft.article"
        label="Article"
        :options="articleOptions"
      />
      <BaseChoice
        v-if="kind === 'verb'"
        v-model="draft.auxiliary"
        label="Perfekt with"
        :options="auxiliaryOptions"
      />
      <div class="grid gap-3 sm:grid-cols-2">
        <div v-for="field in FIELDS[kind]" :key="field.key" class="flex flex-col gap-1">
          <label :for="`${uid}-${field.key}`" class="text-sm font-medium">
            {{ field.label }}
            <span v-if="field.optional" class="text-muted font-normal">(optional)</span>
          </label>
          <input
            :id="`${uid}-${field.key}`"
            v-model="draft[field.key]"
            type="text"
            autocomplete="off"
            :lang="field.german ? 'de' : 'en'"
            class="border-line bg-paper text-ink w-full rounded-lg border px-3 py-2"
          />
        </div>
      </div>
      <label v-if="kind === 'noun'" class="flex items-center gap-2 text-sm">
        <input v-model="draft.pluralOnly" type="checkbox" />
        Plural only (no singular)
      </label>
      <p v-if="duplicate" role="alert" class="text-sm font-semibold">
        This word is already in your list.
      </p>
      <div class="flex flex-wrap gap-2">
        <button
          v-if="!editing"
          type="button"
          class="border-line bg-paper text-ink hover:border-ink rounded-full border px-5 py-2 text-sm"
          @click="back"
        >
          Back
        </button>
        <button
          v-else
          type="button"
          class="border-line bg-paper text-ink hover:border-ink rounded-full border px-5 py-2 text-sm"
          @click="emit('cancel')"
        >
          Cancel
        </button>
        <button
          type="submit"
          class="bg-ink text-paper rounded-full px-5 py-2 text-sm font-semibold disabled:opacity-50"
          :disabled="saving || duplicate"
        >
          {{ editing ? 'Save changes' : 'Save word' }}
        </button>
      </div>
    </template>

    <ul v-if="errors.length > 0" role="alert" class="text-sm font-semibold">
      <li v-for="error in errors" :key="error">{{ error }}</li>
    </ul>
    <p role="status" class="text-muted text-sm">{{ lastSaved }}</p>
  </form>
</template>
