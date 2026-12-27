<script setup lang="ts">
import { Download, Upload } from '@lucide/vue'
import { ref } from 'vue'

import { useBackup } from '../composables/useBackup'

const emit = defineEmits<{ imported: [] }>()

const { busy, message, failed, exportBackup, importBackup } = useBackup()
const fileInput = ref<HTMLInputElement | null>(null)

function onExport(): void {
  void exportBackup()
}

function onChooseFile(): void {
  fileInput.value?.click()
}

function onFileChosen(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  // Clear the input so choosing the same file again still triggers a change.
  if (file === undefined) return
  void importBackup(file).finally(() => {
    input.value = ''
    if (!failed.value) emit('imported')
  })
}
</script>

<template>
  <section aria-labelledby="backup-title" class="border-line mt-8 border-t pt-6">
    <h2 id="backup-title" class="text-base font-semibold">Your data</h2>
    <p class="text-muted mt-1 max-w-prose text-sm">
      Words you add are saved in this browser only. Export a backup now and then, and import it on
      another device or after clearing your browser.
    </p>
    <div class="mt-3 flex flex-wrap gap-2">
      <button
        type="button"
        class="border-line bg-surface text-ink hover:border-ink inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm disabled:opacity-50"
        :disabled="busy"
        @click="onExport"
      >
        <Download :size="16" aria-hidden="true" />
        Export backup
      </button>
      <button
        type="button"
        class="border-line bg-surface text-ink hover:border-ink inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm disabled:opacity-50"
        :disabled="busy"
        @click="onChooseFile"
      >
        <Upload :size="16" aria-hidden="true" />
        Import backup
      </button>
      <input
        ref="fileInput"
        type="file"
        accept="application/json,.json"
        class="hidden"
        aria-label="Backup file to import"
        @change="onFileChosen"
      />
    </div>
    <p role="status" class="mt-3 text-sm" :class="failed ? 'text-ink font-semibold' : 'text-muted'">
      {{ message }}
    </p>
  </section>
</template>
