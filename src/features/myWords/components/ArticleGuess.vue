<script setup lang="ts">
import { computed, ref } from 'vue'

import { describeArticleHint, suggestArticle } from '@/domain/vocab'
import type { Article } from '@/domain/vocab'

import { ARTICLE_STYLES, ARTICLES } from '../constants'

/**
 * The learner guesses the article before seeing it: producing the answer is what
 * makes it stick. `answer` is known when the word is in the built-in vocabulary.
 */
const props = withDefaults(defineProps<{ word: string; answer?: Article }>(), {
  answer: undefined
})
const emit = defineEmits<{ choose: [article: Article] }>()

const chosen = ref<Article | null>(null)
const hint = computed(() => suggestArticle(props.word))

const verdict = computed(() => {
  if (chosen.value === null) return null
  if (props.answer === undefined) return `You chose ${chosen.value} ${props.word}.`
  return chosen.value === props.answer
    ? `Right: ${props.answer} ${props.word}.`
    : `Not quite: it is ${props.answer} ${props.word}.`
})

function choose(article: Article): void {
  if (chosen.value !== null) return
  chosen.value = article
  // A known answer wins, so a wrong guess is never saved.
  emit('choose', props.answer ?? article)
}

function buttonClass(article: Article): string {
  if (chosen.value === null) return 'border-line bg-surface hover:border-ink'
  const highlighted = props.answer ?? chosen.value
  return article === highlighted ? ARTICLE_STYLES[article].soft : 'border-line opacity-50'
}
</script>

<template>
  <div class="flex flex-col gap-3" role="group" aria-label="Choose the article">
    <p class="text-lg font-semibold">
      der, die or das?
      <span class="font-normal" lang="de">{{ word }}</span>
    </p>
    <div class="grid grid-cols-3 gap-2">
      <button
        v-for="article in ARTICLES"
        :key="article"
        type="button"
        class="rounded-lg border px-3 py-3 text-xl font-bold"
        :class="[ARTICLE_STYLES[article].text, buttonClass(article)]"
        :disabled="chosen !== null"
        :aria-pressed="chosen === article"
        @click="choose(article)"
      >
        {{ article }}
      </button>
    </div>
    <p role="status" class="text-sm font-semibold">{{ verdict }}</p>
    <p v-if="verdict !== null && hint !== undefined" class="text-muted text-sm">
      {{ describeArticleHint(hint) }}
    </p>
  </div>
</template>
