import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

import VocabPage from '@/pages/VocabPage.vue'

export const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/nouns' },
  {
    path: '/:tab(my-words|nouns|verbs|modals|words|expressions|grammar)',
    name: 'vocab',
    component: VocabPage
  },
  { path: '/:pathMatch(.*)*', redirect: '/nouns' }
]

export default createRouter({
  history: createWebHistory(),
  routes
})
