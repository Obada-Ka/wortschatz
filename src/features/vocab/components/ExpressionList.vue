<script setup lang="ts">
import { expressionKey } from '@/domain/vocab'
import type { Expression } from '@/domain/vocab'

defineProps<{ expressions: readonly Expression[] }>()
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
      <div class="border-line mt-3 border-l-2 pl-3">
        <p class="example">{{ entry.example }}</p>
        <p class="text-muted mt-0.5 text-sm">{{ entry.translation }}</p>
      </div>
    </li>
  </ul>
</template>
