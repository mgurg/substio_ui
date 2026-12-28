<template>
  <UContainer>
    <UPageHero
        headline="subaro MCP · bezpłatnie"
        title="Twój asystent AI sprawdzi przepisy, zanim je zacytuje"
        description="Claude i ChatGPT często odpowiadają z pamięci: podają artykuły, których nie ma, albo brzmienie sprzed nowelizacji. Po podłączeniu subaro MCP asystent sięga do bazy Dziennika Ustaw i orzecznictwa i wskazuje źródło."
        orientation="horizontal"
        :links="heroLinks"
    >
      <UCard>
        <template #header>
          <p class="text-sm font-medium">Co sprawdził Twój asystent</p>
          <p class="text-xs text-muted">Ilustracja strony aktywności</p>
        </template>
        <ul class="space-y-3">
          <li v-for="item in activityIllustration" :key="item.text" class="flex items-start gap-3 text-sm">
            <UIcon :name="item.icon" class="text-lg shrink-0 mt-0.5" :class="item.color" />
            <span>{{ item.text }}</span>
          </li>
        </ul>
      </UCard>
    </UPageHero>

    <p class="text-center text-sm text-muted -mt-8 mb-8">Bezpłatnie · kilka minut · bez instalacji · Claude i ChatGPT</p>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 py-8 border-y border-default">
      <div v-for="stat in assistantStats" :key="stat.label" class="text-center">
        <div class="text-3xl font-bold text-primary">{{ stat.value }}</div>
        <div class="text-sm text-muted">{{ stat.label }}</div>
      </div>
    </div>

    <UPageSection
        title="Co potrafi"
        description="Asystent dostaje narzędzia do pracy z tekstem prawa. Sam decyduje, kiedy po nie sięgnąć — Ty pytasz jak zwykle."
    >
      <UPageGrid>
        <UPageCard v-for="item in assistantFeatures" :key="item.title" v-bind="item" spotlight />
      </UPageGrid>
    </UPageSection>

    <UPageSection
        id="jak-to-dziala"
        title="Jak to działa"
        description="Podłączenie zajmuje kilka minut i nie wymaga instalowania niczego na komputerze."
        :links="startLinks"
    >
      <UPageGrid class="lg:grid-cols-3">
        <UPageCard v-for="item in assistantSteps" :key="item.title" v-bind="item" />
      </UPageGrid>
    </UPageSection>

    <UPageSection
        title="Widzisz, co asystent sprawdził"
        description="Po podłączeniu dostajesz własną stronę aktywności. Pokazuje każde sięgnięcie do bazy: które przepisy asystent sprawdził, czego szukał i które cytaty okazały się błędne — takie, których nie ma w ustawie albo które wskazują uchylone przepisy."
        :features="activityFeatures"
        orientation="horizontal"
    >
      <AssistantPicture image="claude/09_chat_tool_approval.svg" alt="Asystent korzysta z narzędzia subaro MCP w czacie" />
    </UPageSection>

    <UPageSection title="Dla kogo">
      <UPageGrid class="lg:grid-cols-3">
        <UPageCard v-for="item in assistantAudience" :key="item.title" v-bind="item" />
      </UPageGrid>
    </UPageSection>

    <UPageSection
        title="Dane i prywatność"
        description="Mówimy wprost, co widzimy i co zapisujemy."
        :links="privacyLinks"
    >
      <UPageGrid class="lg:grid-cols-4">
        <UPageCard v-for="item in assistantPrivacy" :key="item.title" v-bind="item" variant="subtle" />
      </UPageGrid>
    </UPageSection>

    <UAlert
        color="neutral"
        variant="subtle"
        icon="i-lucide-info"
        title="Ograniczenia"
        class="mb-16"
    >
      <template #description>
        To narzędzie do researchu, nie porada prawna — wynik zawsze weryfikuje prawnik. Baza nie jest oficjalnym źródłem prawa:
        wiążący jest wyłącznie tekst ogłoszony w dzienniku urzędowym. Opublikowany tekst nie zawsze jest obowiązującym prawem,
        a część starszych aktów pochodzi z rozpoznawania tekstu skanów i może zawierać błędy.
      </template>
    </UAlert>

    <UPageSection title="Najczęstsze pytania">
      <!-- unmount-on-hide: the answers must be in the HTML, also for search engines and AI assistants -->
      <UAccordion :items="assistantFaq" :unmount-on-hide="false" class="max-w-3xl mx-auto w-full" />
    </UPageSection>

    <UPageCTA
        title="Podłącz asystenta — to bezpłatne"
        description="Kreator przeprowadzi Cię krok po kroku przez Claude albo ChatGPT."
        variant="subtle"
        :links="startLinks"
        class="mb-16"
    />
  </UContainer>
</template>

<script setup lang="ts">
import {
  activityIllustration, assistantAudience, assistantFaq, assistantFeatures, assistantPrivacy, assistantStats, assistantSteps,
} from '~/constants/assistantLanding'
import { PRIVACY_URL } from '~/constants/legal'
import { assistantSchema } from '~/utils/seo'

const DESCRIPTION = 'Bezpłatny konektor MCP: Twój asystent AI sprawdza przepisy Dziennika Ustaw i orzecznictwo w aktualnej bazie, zamiast odpowiadać z pamięci.'

usePageSeo({
  title: 'subaro MCP — baza polskiego prawa dla Claude i ChatGPT',
  description: DESCRIPTION,
  schema: assistantSchema(useRuntimeConfig().public.baseDomain, DESCRIPTION),
})

const startLinks = [
  { label: 'Podłącz za darmo', to: '/asystent/start', icon: 'i-lucide-plug', size: 'xl' as const },
]

const heroLinks = [
  ...startLinks,
  { label: 'Jak to działa', to: '#jak-to-dziala', color: 'neutral' as const, variant: 'subtle' as const, trailingIcon: 'i-lucide-arrow-down', size: 'xl' as const },
]

const privacyLinks = [
  { label: 'Polityka prywatności', to: PRIVACY_URL, target: '_blank', color: 'neutral' as const, variant: 'link' as const, trailingIcon: 'i-lucide-arrow-right' },
]

const activityFeatures = [
  { title: 'Liczba sprawdzonych cytatów i wychwyconych błędów', icon: 'i-lucide-list-checks' },
  { title: 'Każde zapytanie z godziną i wynikiem', icon: 'i-lucide-clock' },
  { title: 'Tylko Twoje wywołania — strona otwiera się z osobnego linku, nie z klucza', icon: 'i-lucide-key-round' },
]
</script>
