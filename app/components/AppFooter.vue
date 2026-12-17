<script setup lang="ts">
import type {NavigationMenuItem} from '@nuxt/ui'
import {PRIVACY_URL, TERMS_URL} from '~/constants/legal'

const items: NavigationMenuItem[] = [
  {
    label: 'Regulamin',
    to: TERMS_URL,
    target: '_blank'
  },
  {
    label: 'Polityka prywatności',
    to: PRIVACY_URL,
    target: '_blank'
  },
  {
    label: 'Asystent AI',
    to: '/asystent'
  },
  {
    label: 'Blog',
    to: '/blog'
  }
]
</script>

<template>
  <USeparator
      class="h-px"
  />
  <UFooter>
    <template #left>
      <p class="text-muted text-sm">Copyright © {{ new Date().getFullYear() }}</p>
    </template>

    <UNavigationMenu :items="items" variant="link"/>
  </UFooter>
</template>
