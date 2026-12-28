<template>
  <UApp :locale="pl">
    <NuxtLoadingIndicator/>

    <NuxtLayout>
      <NuxtPage/>
    </NuxtLayout>
  </UApp>
</template>

<script setup lang="ts">
import {pl} from '@nuxt/ui/locale'
import {SITE_NAME, canonicalUrl} from '~/utils/seo'

const route = useRoute()
const {baseDomain} = useRuntimeConfig().public
const canonical = computed(() => canonicalUrl(baseDomain, route.path))

useHead({
  link: () => (canonical.value ? [{key: 'canonical', rel: 'canonical', href: canonical.value}] : []),
})
useSeoMeta({
  ogSiteName: SITE_NAME,
  ogLocale: 'pl_PL',
  ogUrl: () => canonical.value,
  ogImage: new URL('/og.png', baseDomain).toString(),
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: 'Subaro: substytucje procesowe i baza polskiego prawa dla asystentów AI',
  twitterCard: 'summary_large_image',
})
</script>