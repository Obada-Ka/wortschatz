<script setup lang="ts">
import { wordKey } from '@/domain/vocab'
import type { Word } from '@/domain/vocab'

defineProps<{ words: readonly Word[] }>()
</script>

<template>
  <div class="border-line bg-surface overflow-hidden rounded-lg border">
    <div
      class="border-line text-muted hidden grid-cols-[minmax(12rem,1fr)_minmax(10rem,1fr)_minmax(16rem,2fr)] gap-x-4 border-b px-5 py-2 text-xs lg:grid"
      aria-hidden="true"
    >
      <span>Word</span>
      <span>Meaning</span>
      <span>Example</span>
    </div>
    <ul class="divide-line divide-y">
      <li
        v-for="(entry, index) in words"
        :key="wordKey(entry)"
        class="grid gap-x-4 gap-y-2 px-5 py-3 lg:grid-cols-[minmax(12rem,1fr)_minmax(10rem,1fr)_minmax(16rem,2fr)] lg:items-baseline"
      >
        <p class="text-lg leading-tight font-semibold wrap-break-word sm:text-xl">
          <span class="text-muted mr-1.5 text-sm font-normal tabular-nums">{{ index + 1 }}.</span>
          {{ entry.word }}
        </p>
        <div>
          <span class="field-label">Meaning</span>
          {{ entry.meaning }}
        </div>
        <div>
          <p class="example">{{ entry.example }}</p>
          <p v-if="entry.translation" class="text-muted mt-0.5 text-sm">
            {{ entry.translation }}
          </p>
        </div>
      </li>
    </ul>
  </div>
</template>
