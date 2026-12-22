<script setup lang="ts">
import { Play, Square } from '@lucide/vue'

import { useSpeech } from '@/composables/useSpeech'
import { expressionKey } from '@/domain/vocab'
import type { Expression } from '@/domain/vocab'

defineProps<{ expressions: readonly Expression[] }>()

const { isSupported, speakingId, speak } = useSpeech()
</script>

<template>
  <ul class="space-y-3">
    <li
      v-for="(entry, index) in expressions"
      :key="expressionKey(entry)"
      class="border-line bg-surface rounded-lg border px-5 py-4"
    >
      <p class="text-base leading-snug font-semibold wrap-break-word sm:text-lg">
        <span class="text-muted mr-1.5 text-sm font-normal tabular-nums">{{ index + 1 }}.</span>
        {{ entry.expression }}
      </p>
      <p class="text-muted mt-1 text-sm">{{ entry.meaning }}</p>
      <div class="border-line mt-3 flex items-start gap-3 border-l-2 pl-3">
        <div class="min-w-0 flex-1">
          <p class="example" lang="de">{{ entry.example }}</p>
          <p class="text-muted mt-0.5 text-sm">{{ entry.translation }}</p>
        </div>
        <button
          v-if="isSupported"
          type="button"
          class="bg-surface text-ink hover:border-ink inline-flex size-9 shrink-0 items-center justify-center rounded-full border"
          :class="speakingId === expressionKey(entry) ? 'border-ink' : 'border-line'"
          :aria-label="
            speakingId === expressionKey(entry)
              ? 'Stop the audio'
              : 'Listen to the example in German'
          "
          :aria-pressed="speakingId === expressionKey(entry)"
          @click="speak(entry.example, expressionKey(entry))"
        >
          <Square
            v-if="speakingId === expressionKey(entry)"
            :size="14"
            fill="currentColor"
            aria-hidden="true"
          />
          <Play v-else :size="16" aria-hidden="true" />
        </button>
      </div>
    </li>
  </ul>
</template>
