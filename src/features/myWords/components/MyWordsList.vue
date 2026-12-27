<script setup lang="ts">
import { Pencil, Trash2 } from '@lucide/vue'
import { ref } from 'vue'

import type { UserEntry, UserWord } from '@/domain/userData'

import { ARTICLE_STYLES, KIND_LABEL } from '../constants'
import { headwordOf } from '../dictionary'

defineProps<{ words: readonly UserWord[] }>()
const emit = defineEmits<{ edit: [word: UserWord]; remove: [id: string] }>()

/** The word waiting for a second tap to confirm deleting it. */
const confirming = ref<string | null>(null)

function grammarLine(entry: UserEntry): string {
  if (entry.kind === 'noun') {
    if (entry.data.pluralOnly) return 'plural only'
    return entry.data.plural === null ? 'no plural' : `Plural: ${entry.data.plural}`
  }
  if (entry.kind === 'verb') {
    const { present, preterite, auxiliary, participle } = entry.data
    return `${present.ich} · ${present.er} · ${preterite} · ${auxiliary === 'sein' ? 'ist' : 'hat'} ${participle}`
  }
  return ''
}

function confirmRemove(id: string): void {
  confirming.value = null
  emit('remove', id)
}
</script>

<template>
  <ul class="border-line bg-surface divide-line divide-y overflow-hidden rounded-lg border">
    <li v-for="(word, index) in words" :key="word.id" class="px-5 py-4">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="text-lg leading-tight font-semibold wrap-break-word sm:text-xl" lang="de">
            <span class="text-muted mr-1.5 text-sm font-normal tabular-nums">{{ index + 1 }}.</span>
            <template v-if="word.entry.kind === 'noun'">
              <span :class="ARTICLE_STYLES[word.entry.data.article].text">{{
                word.entry.data.article
              }}</span>
              {{ word.entry.data.word }}
            </template>
            <template v-else>{{ headwordOf(word.entry) }}</template>
            <span class="text-muted ml-1 text-sm font-normal" lang="en">{{
              KIND_LABEL[word.entry.kind]
            }}</span>
          </p>
          <p v-if="grammarLine(word.entry) !== ''" class="text-muted mt-0.5 text-sm" lang="de">
            {{ grammarLine(word.entry) }}
          </p>
          <p class="mt-1">{{ word.entry.data.meaning }}</p>
          <p class="example mt-1" lang="de">{{ word.entry.data.example }}</p>
          <p v-if="word.entry.data.translation" class="text-muted mt-0.5 text-sm">
            {{ word.entry.data.translation }}
          </p>
        </div>

        <div class="flex shrink-0 items-center gap-2">
          <template v-if="confirming === word.id">
            <span class="text-sm">Delete?</span>
            <button
              type="button"
              class="bg-ink text-paper rounded-full px-3 py-1.5 text-sm font-semibold"
              @click="confirmRemove(word.id)"
            >
              Yes
            </button>
            <button
              type="button"
              class="border-line bg-paper text-ink hover:border-ink rounded-full border px-3 py-1.5 text-sm"
              @click="confirming = null"
            >
              No
            </button>
          </template>
          <template v-else>
            <button
              type="button"
              class="border-line bg-paper text-ink hover:border-ink inline-flex size-9 items-center justify-center rounded-full border"
              :aria-label="`Edit ${headwordOf(word.entry)}`"
              @click="emit('edit', word)"
            >
              <Pencil :size="15" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="border-line bg-paper text-ink hover:border-ink inline-flex size-9 items-center justify-center rounded-full border"
              :aria-label="`Delete ${headwordOf(word.entry)}`"
              @click="confirming = word.id"
            >
              <Trash2 :size="15" aria-hidden="true" />
            </button>
          </template>
        </div>
      </div>
    </li>
  </ul>
</template>
