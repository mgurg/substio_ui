<template>
  <UContainer class="max-w-4xl">
    <div class="mb-8">
      <p class="text-sm font-medium text-primary mb-2">Twój asystent prawny</p>
      <h1 class="text-3xl font-bold mb-3">Co robił Twój asystent</h1>
      <p class="text-gray-600 dark:text-gray-400">
        Za każdym razem, gdy Twój asystent AI pracuje z przepisami, korzysta z naszej bazy polskiego prawa:
        sprawdza, czy cytowane przepisy istnieją, wyszukuje właściwe artykuły i orzecznictwo.
        Tu widzisz, co dla Ciebie sprawdził.
      </p>
    </div>

    <div v-if="pending && !events.length" class="space-y-4">
      <USkeleton class="h-28 w-full" />
      <USkeleton v-for="i in 4" :key="i" class="h-16 w-full" />
    </div>

    <div v-else-if="error && !events.length" class="text-center py-20">
      <UIcon name="i-lucide-key-round" class="text-gray-400 text-5xl mb-4" />
      <h2 class="text-xl font-semibold mb-2">Nie rozpoznajemy tego linku</h2>
      <p class="text-gray-500">
        Otwórz link z naszego maila albo sprawdź, czy adres jest skopiowany w całości.
        Nie masz już linku? Napisz na <ULink to="mailto:info@subaro.pl" class="underline">info@subaro.pl</ULink>
        z adresu podanego przy pobraniu klucza.
      </p>
    </div>

    <template v-else>
      <UCard v-if="summary && summary.calls" class="mb-10">
        <p class="text-lg mb-6">
          Od {{ sinceLabel }} asystent sprawdził dla Ciebie
          <strong>{{ plural(summary.citations_checked, 'cytat', 'cytaty', 'cytatów') }}</strong>
          <template v-if="summary.citation_problems">
            i wychwycił <strong class="text-warning">{{ plural(summary.citation_problems, 'błędny', 'błędne', 'błędnych') }}</strong>
            — takie, których nie ma w ustawie albo które wskazują uchylone przepisy
          </template>.
        </p>
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div v-for="stat in stats" :key="stat.label" class="text-center">
            <UIcon :name="stat.icon" class="text-primary text-2xl" />
            <div class="text-2xl font-bold">{{ stat.value }}</div>
            <div class="text-xs text-gray-500">{{ stat.label }}</div>
          </div>
        </div>
      </UCard>

      <div v-if="!events.length" class="text-center py-16">
        <UIcon name="i-lucide-hourglass" class="text-gray-400 text-5xl mb-4" />
        <h2 class="text-xl font-semibold mb-2">Jeszcze nic tu nie ma</h2>
        <p class="text-gray-500">Gdy Twój asystent zacznie korzystać z bazy prawa, jego praca pojawi się na tej stronie.</p>
      </div>

      <section v-for="group in groups" :key="group.day" class="mb-8">
        <h2 class="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-3">{{ group.day }}</h2>
        <ul class="space-y-3">
          <li
            v-for="(event, index) in group.events"
            :key="event.at + index"
            class="flex gap-4 rounded-lg border border-gray-200 dark:border-gray-800 p-4"
          >
            <UIcon :name="view(event).icon" class="text-xl mt-0.5 flex-shrink-0" :class="toneClass[view(event).tone]" />
            <div class="min-w-0 flex-1">
              <div class="flex justify-between gap-3">
                <p class="font-medium break-words">{{ view(event).title }}</p>
                <span class="text-xs text-gray-400 whitespace-nowrap">{{ timeLabel(event.at) }}</span>
              </div>
              <p v-if="view(event).detail" class="text-sm text-gray-600 dark:text-gray-400 mt-1">{{ view(event).detail }}</p>
              <ul v-if="view(event).items.length" class="mt-2 space-y-1">
                <li v-for="item in view(event).items" :key="item" class="text-sm flex gap-2" :class="toneClass[view(event).tone]">
                  <UIcon name="i-lucide-triangle-alert" class="mt-0.5 flex-shrink-0" />
                  <span>{{ item }}</span>
                </li>
              </ul>
            </div>
          </li>
        </ul>
      </section>

      <div v-if="nextBefore" class="flex justify-center my-8">
        <UButton :loading="loadingMore" variant="outline" icon="i-lucide-chevrons-down" @click="loadMore">
          Pokaż wcześniejsze
        </UButton>
      </div>
    </template>
  </UContainer>
</template>

<script setup lang="ts">
import type { ActivityEvent, ActivityPage, EventView, Tone } from '~/utils/agentActivity'
import { dayLabel, describeEvent, groupByDay, plural, summaryStats, timeLabel } from '~/utils/agentActivity'

const route = useRoute()
const key = String(route.params.key)

useHead({
  title: 'Co robił Twój asystent',
  meta: [
    { name: 'robots', content: 'noindex, nofollow' },
    // The code in the URL is a credential: never send it in a Referer.
    { name: 'referrer', content: 'no-referrer' },
  ],
})

const { data, pending, error } = await useFetch<ActivityPage>(`/api/agent-activity/${encodeURIComponent(key)}`)

const summary = computed(() => data.value?.summary ?? null)
const older = ref<ActivityEvent[]>([])
const nextBefore = ref<string | null>(null)
const loadingMore = ref(false)
watch(data, (page) => { nextBefore.value = page?.next_before ?? null }, { immediate: true })

const events = computed(() => [...(data.value?.events ?? []), ...older.value])
const groups = computed(() => groupByDay(events.value))
const stats = computed(() => (summary.value ? summaryStats(summary.value) : []))
const sinceLabel = computed(() => (summary.value?.since ? dayLabel(summary.value.since) : ''))

const views = new WeakMap<ActivityEvent, EventView>()
function view(event: ActivityEvent): EventView {
  let cached = views.get(event)
  if (!cached) {
    cached = describeEvent(event)
    views.set(event, cached)
  }
  return cached
}

const toneClass: Record<Tone, string> = {
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-error',
  neutral: 'text-gray-500',
}

async function loadMore() {
  if (!nextBefore.value) return
  loadingMore.value = true
  try {
    const page = await $fetch<ActivityPage>(`/api/agent-activity/${encodeURIComponent(key)}`, { query: { before: nextBefore.value } })
    older.value.push(...page.events)
    nextBefore.value = page.next_before
  } finally {
    loadingMore.value = false
  }
}
</script>
