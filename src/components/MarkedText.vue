<script setup lang="ts">
import { computed } from 'vue'

import { splitMarked } from '@/utils/text'

/** Renders text where *asterisks* mark words to highlight, e.g. the conjugated verb. */
const props = defineProps<{ text: string }>()

const parts = computed(() => splitMarked(props.text))
</script>

<template>
  <template v-for="(part, index) in parts" :key="index">
    <strong v-if="part.marked" class="text-sein font-semibold">{{ part.text }}</strong>
    <template v-else>{{ part.text }}</template>
  </template>
</template>
