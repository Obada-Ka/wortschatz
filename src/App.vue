<script setup lang="ts">
import ThemeToggle from '@/components/ThemeToggle.vue'
import { BackupPanel } from '@/features/backup'
</script>

<template>
  <header
    class="mx-auto flex max-w-[1100px] items-end justify-between gap-4 px-4 pt-6 pb-4 sm:px-6 sm:pt-8 sm:pb-5"
  >
    <div>
      <h1 class="text-3xl leading-none font-bold tracking-tight sm:text-4xl">Wortschatz</h1>
      <p class="text-muted mt-1.5 text-sm sm:mt-2 sm:text-base">My German vocabulary</p>
    </div>
    <ThemeToggle />
  </header>
  <RouterView />
  <BackupPanel />
</template>
