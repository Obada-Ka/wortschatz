<script setup lang="ts">
import { computed } from 'vue'

import MarkedText from '@/components/MarkedText.vue'
import { connectorKey } from '@/domain/vocab'
import type { Connector, ConnectorGroup } from '@/domain/vocab'

const props = defineProps<{ connectors: readonly Connector[] }>()

/** One slot of a word-order pattern; `verb` slots are highlighted. */
interface Slot {
  text: string
  verb?: boolean
  connector?: boolean
}

interface GroupInfo {
  key: ConnectorGroup
  title: string
  rule: string
  patterns: Slot[][]
  frontLabel?: string
}

const groups: GroupInfo[] = [
  {
    key: 'position0',
    title: 'Gruppe 1 · Position 0',
    rule: 'The connector stands outside the clause. Word order stays normal: subject, then verb.',
    patterns: [
      [
        { text: 'Hauptsatz,' },
        { text: 'aber', connector: true },
        { text: 'Subjekt' },
        { text: 'Verb', verb: true },
        { text: '…' }
      ]
    ]
  },
  {
    key: 'position1',
    title: 'Gruppe 2 · Position 1',
    rule: 'The connector takes position 1, so the conjugated verb comes straight after it and the subject moves behind the verb.',
    patterns: [
      [
        { text: 'Hauptsatz,' },
        { text: 'deshalb', connector: true },
        { text: 'Verb', verb: true },
        { text: 'Subjekt' },
        { text: '…' }
      ]
    ]
  },
  {
    key: 'verbEnd',
    title: 'Gruppe 3 · Verb am Ende',
    rule: 'The connector starts a subordinate clause (Nebensatz), so the conjugated verb goes to the end. When the Nebensatz comes first, it fills position 1 of the sentence, so the main clause starts with its verb: Weil …, bin ich …',
    patterns: [
      [
        { text: 'Hauptsatz,' },
        { text: 'weil', connector: true },
        { text: 'Subjekt …' },
        { text: 'Verb', verb: true }
      ],
      [
        { text: 'Weil', connector: true },
        { text: 'Subjekt …' },
        { text: 'Verb,', verb: true },
        { text: 'Verb', verb: true },
        { text: 'Subjekt …' }
      ]
    ],
    frontLabel: 'Nebensatz first'
  },
  {
    key: 'twoPart',
    title: 'Zweiteilige Konnektoren',
    rule: 'Two words work together to link two parts of the same idea. With je … desto, the verb goes to the end after je and straight after desto.',
    patterns: []
  }
]

/** Connectors per group, numbered across the whole list in the order shown. */
const sections = computed(() => {
  const ordered = groups.flatMap((group) =>
    props.connectors.filter((entry) => entry.group === group.key)
  )
  const numbers = new Map(ordered.map((entry, index) => [connectorKey(entry), index + 1]))
  return groups
    .map((group) => ({
      ...group,
      items: ordered
        .filter((entry) => entry.group === group.key)
        .map((entry) => ({ entry, number: numbers.get(connectorKey(entry)) ?? 0 }))
    }))
    .filter((section) => section.items.length > 0)
})
</script>

<template>
  <div class="space-y-8">
    <section v-for="section in sections" :key="section.key" class="space-y-3">
      <header class="space-y-2">
        <h2 class="text-lg font-semibold sm:text-xl">{{ section.title }}</h2>
        <p class="text-muted max-w-prose text-sm">{{ section.rule }}</p>
        <div
          v-for="(pattern, index) in section.patterns"
          :key="index"
          class="flex flex-wrap items-center gap-1.5 text-sm"
          aria-hidden="true"
        >
          <span
            v-for="(slot, slotIndex) in pattern"
            :key="slotIndex"
            class="rounded-md border px-2 py-0.5"
            :class="
              slot.verb
                ? 'bg-sein-soft text-sein border-transparent font-semibold'
                : slot.connector
                  ? 'border-ink font-semibold'
                  : 'border-line text-muted'
            "
          >
            {{ slot.text }}
          </span>
        </div>
      </header>

      <ul class="space-y-3">
        <li
          v-for="{ entry, number } in section.items"
          :key="connectorKey(entry)"
          class="border-line bg-surface rounded-lg border px-5 py-4"
        >
          <p class="text-base leading-snug font-semibold wrap-break-word sm:text-lg">
            <span class="text-muted mr-1.5 text-sm font-normal tabular-nums">{{ number }}.</span>
            {{ entry.connector }}
            <span class="text-muted ml-1 text-sm font-normal">{{ entry.meaning }}</span>
          </p>

          <div class="border-line mt-3 flex flex-col gap-3 border-l-2 pl-3">
            <div>
              <p v-if="entry.frontExample" class="text-muted mb-0.5 text-xs">Hauptsatz first</p>
              <p class="example" lang="de"><MarkedText :text="entry.example" /></p>
              <p class="text-muted mt-0.5 text-sm">{{ entry.translation }}</p>
            </div>
            <div v-if="entry.frontExample">
              <p class="text-muted mb-0.5 text-xs">{{ section.frontLabel }}</p>
              <p class="example" lang="de"><MarkedText :text="entry.frontExample" /></p>
              <p class="text-muted mt-0.5 text-sm">{{ entry.frontTranslation }}</p>
            </div>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
