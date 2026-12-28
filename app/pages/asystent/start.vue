<template>
  <UContainer class="max-w-3xl py-8">
    <div class="mb-10">
      <ULink to="/asystent" class="text-sm font-medium text-primary mb-2 inline-flex items-center gap-1">
        <UIcon name="i-lucide-arrow-left" /> subaro MCP — co to jest?
      </ULink>
      <h1 class="text-3xl font-bold mb-3">Podłącz bazę polskiego prawa do swojego asystenta AI</h1>
      <p class="text-gray-600 dark:text-gray-400">
        Claude albo ChatGPT zamiast odpowiadać z pamięci sprawdzi przepisy i orzecznictwo w aktualnej bazie:
        czy cytowany artykuł istnieje, co dokładnie mówi i czy nie został uchylony. Podłączenie zajmuje kilka minut.
      </p>
    </div>

    <!-- 1. E-mail → klucz -->
    <UCard class="mb-6">
      <template #header>
        <h2 class="font-semibold">1. Wygeneruj swój adres</h2>
      </template>
      <form class="flex flex-col sm:flex-row gap-3" @submit.prevent="generate">
        <UInput
          v-model="email"
          type="email"
          required
          autocomplete="email"
          placeholder="twoj@adres.pl"
          class="flex-1"
          :disabled="requesting"
        />
        <UButton type="submit" :loading="requesting" icon="i-lucide-key-round">
          {{ key ? 'Wygeneruj nowy adres' : 'Wygeneruj adres' }}
        </UButton>
      </form>
      <p class="text-xs text-gray-500 mt-3">
        Na ten e-mail wyślemy link do historii pracy asystenta. Zapisujemy go też, żeby móc się z Tobą
        skontaktować w sprawie usługi (zmiany, awarie, pytania o jakość odpowiedzi); nie wysyłamy reklam.
        Za każdym razem powstaje nowy klucz z pustą historią, a poprzednie działają dalej. Szczegóły:
        <ULink :to="PRIVACY_URL" target="_blank" class="underline">Polityka prywatności</ULink>,
        <ULink :to="TERMS_URL" target="_blank" class="underline">Regulamin</ULink>.
      </p>
      <UAlert v-if="requestError" class="mt-4" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="requestError" />
    </UCard>

    <template v-if="key">
      <!-- 2. Adres konektora -->
      <UCard class="mb-6">
        <template #header>
          <h2 class="font-semibold">{{ activityKey ? '2. Skopiuj adres konektora i link do historii' : '2. Skopiuj adres konektora' }}</h2>
        </template>
        <p class="text-sm font-medium mb-1">Adres konektora</p>
        <!-- The address carries the key: masked in session replays. -->
        <div class="flex gap-3" data-sentry-mask>
          <UInput :model-value="url" readonly class="flex-1 font-mono" @focus="selectAll" @copy="urlCopied = true" />
          <UButton :icon="copied === 'url' ? 'i-lucide-check' : 'i-lucide-copy'" @click="copy('url')">
            {{ copied === 'url' ? 'Skopiowano' : 'Kopiuj' }}
          </UButton>
        </div>
        <UAlert
          class="mt-4"
          color="warning"
          variant="subtle"
          icon="i-lucide-shield-alert"
          title="Adres zawiera Twój klucz"
          description="Nie udostępniaj go innym: kto go zna, może korzystać z usługi w Twoim imieniu. Zapisz go: nie pokażemy go ponownie."
        />
        <template v-if="activityKey">
        <p class="text-sm font-medium mt-6 mb-1">Link do historii</p>
        <div class="flex gap-3" data-sentry-mask>
          <UInput :model-value="historyUrl" readonly class="flex-1 font-mono" @focus="selectAll" />
          <UButton variant="outline" :icon="copied === 'history' ? 'i-lucide-check' : 'i-lucide-copy'" @click="copy('history')">
            {{ copied === 'history' ? 'Skopiowano' : 'Kopiuj' }}
          </UButton>
        </div>
        <p class="text-sm text-gray-500 mt-2">
          Pod tym linkiem zobaczysz, co sprawdzał Twój asystent. Zapisz go i nie udostępniaj: otwiera historię bez logowania.
          Wysyłamy go też na Twój e-mail, ale nie musisz na niego czekać.
        </p>
        </template>
      </UCard>

      <!-- 3. Wybór asystenta -->
      <UCard class="mb-6" :class="{ 'opacity-50 pointer-events-none': !urlCopied }">
        <template #header>
          <h2 class="font-semibold">3. Wybierz asystenta</h2>
          <p v-if="!urlCopied" class="text-sm text-gray-500">Najpierw skopiuj adres.</p>
        </template>
        <div class="grid grid-cols-2 gap-4">
          <button
            v-for="(info, id) in ASSISTANTS"
            :key="id"
            type="button"
            class="rounded-lg border-2 p-6 text-center transition-colors"
            :class="assistant === id ? 'border-primary bg-primary/5' : 'border-gray-200 dark:border-gray-800 hover:border-primary/50'"
            @click="choose(id)"
          >
            <UIcon :name="info.icon" class="text-3xl text-primary mb-2" />
            <div class="font-semibold">{{ info.label }}</div>
          </button>
        </div>
      </UCard>

      <!-- 4–6. Plansze i „Wypróbuj” -->
      <UCard v-if="assistant" ref="stepsCard" class="mb-6">
        <template #header>
          <div class="flex items-center justify-between gap-4 mb-2">
            <h2 class="font-semibold">4. Podłącz w {{ ASSISTANTS[assistant].label }}</h2>
            <span class="text-sm text-gray-500 whitespace-nowrap">Krok {{ step + 1 }} z {{ steps.length + 1 }}</span>
          </div>
          <UProgress :model-value="step + 1" :max="steps.length + 1" size="sm" />
        </template>

        <div v-if="current">
          <div class="flex items-center gap-2 mb-2">
            <h3 class="text-lg font-semibold">{{ current.title }}</h3>
            <UBadge v-if="current.optional" color="neutral" variant="subtle">opcjonalnie</UBadge>
          </div>
          <p class="text-gray-600 dark:text-gray-400 mb-4">{{ current.text }}</p>
          <div v-if="current.copy === 'instruction'" class="mb-4 rounded-lg bg-gray-50 dark:bg-gray-900 p-4 text-sm">
            <p class="mb-3">{{ INSTRUCTION }}</p>
            <UButton size="sm" variant="outline" :icon="copied === 'instruction' ? 'i-lucide-check' : 'i-lucide-copy'" @click="copy('instruction')">
              {{ copied === 'instruction' ? 'Skopiowano' : 'Kopiuj instrukcję' }}
            </UButton>
          </div>
          <div v-else-if="current.copy" class="mb-4 flex gap-2">
            <UButton size="sm" variant="outline" :icon="copied === current.copy ? 'i-lucide-check' : 'i-lucide-copy'" @click="copy(current.copy)">
              {{ copied === current.copy ? 'Skopiowano' : current.copy === 'url' ? 'Kopiuj adres' : `Kopiuj nazwę ${CONNECTOR_NAME}` }}
            </UButton>
          </div>
          <AssistantPicture :image="current.image" :alt="current.title" />
        </div>

        <div v-else>
          <h3 class="text-lg font-semibold mb-2">Wypróbuj</h3>
          <p class="text-gray-600 dark:text-gray-400 mb-4">
            Otworzymy nowy czat z pytaniem, na którym dobrze widać różnicę między odpowiedzią z pamięci a odpowiedzią opartą na bazie przepisów.
            Jeśli pole czatu pozostanie puste, wklej pytanie samodzielnie.
          </p>
          <div class="mb-4 rounded-lg bg-gray-50 dark:bg-gray-900 p-4 text-sm">{{ TRY_QUESTION }}</div>
          <div class="flex flex-wrap gap-3 mb-6">
            <UButton icon="i-lucide-external-link" @click="tryIt">Wypróbuj w {{ ASSISTANTS[assistant].label }}</UButton>
            <UButton variant="outline" :icon="copied === 'question' ? 'i-lucide-check' : 'i-lucide-copy'" @click="copy('question')">
              {{ copied === 'question' ? 'Skopiowano' : 'Kopiuj pytanie' }}
            </UButton>
          </div>
          <template v-if="approvalImage">
            <p class="text-sm text-gray-600 dark:text-gray-400 mb-3">
              Przy pierwszym użyciu {{ ASSISTANTS[assistant].label }} zapyta o zgodę na użycie narzędzia — kliknij „Always allow”.
            </p>
            <AssistantPicture :image="approvalImage" alt="Zgoda na użycie narzędzia" />
          </template>
        </div>

        <template #footer>
          <div class="flex justify-between">
            <UButton variant="ghost" icon="i-lucide-arrow-left" :disabled="step === 0" @click="step--">Wstecz</UButton>
            <UButton v-if="current" trailing-icon="i-lucide-arrow-right" @click="step++">
              {{ current.optional ? 'Dalej (lub pomiń)' : 'Dalej' }}
            </UButton>
          </div>
        </template>
      </UCard>

      <!-- 7. Czekanie na pierwsze użycie -->
      <UCard v-if="usage.state !== 'idle'" class="mb-6">
        <div v-if="usage.state === 'waiting'" class="flex items-center gap-3">
          <UIcon name="i-lucide-loader-circle" class="animate-spin text-primary text-2xl flex-shrink-0" />
          <div>
            <p class="font-semibold">Czekam na pierwsze użycie…</p>
            <p class="text-sm text-gray-500">Gdy asystent sięgnie do bazy prawa, zobaczysz to tutaj.</p>
          </div>
        </div>
        <div v-else-if="usage.state === 'done'">
          <p class="font-semibold text-success flex items-center gap-2 mb-2">
            <UIcon name="i-lucide-circle-check" class="text-2xl" /> Działa! Asystent skorzystał z bazy prawa.
          </p>
          <p v-if="usage.countdown > 0" class="text-sm text-gray-500 mb-4">Za {{ usage.countdown }} s przejdziesz do podglądu jego pracy.</p>
          <div class="flex gap-3">
            <UButton icon="i-lucide-arrow-right" @click="openActivity">Zobacz, co robi asystent</UButton>
            <UButton v-if="usage.countdown > 0" variant="ghost" @click="stopCountdown">Zostań tutaj</UButton>
          </div>
        </div>
        <div v-else>
          <p class="font-semibold mb-2">Nie widzimy jeszcze żadnego użycia</p>
          <ul class="text-sm text-gray-600 dark:text-gray-400 list-disc pl-5 space-y-1 mb-4">
            <li>Czy konektor ma status „Connected”?</li>
            <li>Czy przy pytaniu o zgodę kliknięto „Always allow” (albo „Allow once”)?</li>
            <li>Czy konektor jest włączony w tym czacie (menu narzędzi pod polem wiadomości)?</li>
          </ul>
          <UButton variant="outline" icon="i-lucide-refresh-cw" @click="startWatching(usage.baseline)">Sprawdź ponownie</UButton>
        </div>
      </UCard>
    </template>
  </UContainer>
</template>

<script setup lang="ts">
import type { ActivityPage } from '~/utils/agentActivity'
import type { Assistant } from '~/utils/assistantSetup'
import { PRIVACY_URL, TERMS_URL } from '~/constants/legal'
import {
  APPROVAL_IMAGE, ASSISTANTS, CONNECTOR_NAME, INSTRUCTION, STEPS, TRY_QUESTION,
  connectorUrl, hasNewActivity, newestEventAt, tryUrl,
} from '~/utils/assistantSetup'

useSeoMeta({
  title: 'Podłącz bazę polskiego prawa do Claude i ChatGPT',
  description: 'Kreator podłączenia subaro MCP: Twój asystent AI sprawdzi przepisy i orzecznictwo w aktualnej bazie zamiast odpowiadać z pamięci.',
  robots: 'noindex, follow', // the page to find is the description at /asystent
})

const POLL_MS = 4000
const POLL_LIMIT_MS = 5 * 60 * 1000
const REDIRECT_SECONDS = 5

const toast = useToast()
const { mcpUrl } = useRuntimeConfig().public

// The key and the history code live only in this page's memory: not in the URL, not in localStorage.
const email = ref('')
const key = ref<string | null>(null)
const activityKey = ref<string | null>(null)
const requesting = ref(false)
const requestError = ref<string | null>(null)
const url = computed(() => (key.value ? connectorUrl(mcpUrl, key.value) : ''))
const historyUrl = computed(() => (activityKey.value ? new URL(`/asystent/${activityKey.value}`, window.location.origin).toString() : ''))

const copied = ref<string | null>(null)
const urlCopied = ref(false)

const assistant = ref<Assistant | null>(null)
const step = ref(0)
const stepsCard = useTemplateRef('stepsCard')
const steps = computed(() => (assistant.value ? STEPS[assistant.value] : []))
const current = computed(() => steps.value[step.value] ?? null)
const approvalImage = computed(() => (assistant.value ? APPROVAL_IMAGE[assistant.value] : undefined))

const usage = reactive({
  state: 'idle' as 'idle' | 'waiting' | 'done' | 'timeout',
  // undefined: not read yet (the read failed), so no event can be told apart as new.
  baseline: undefined as string | null | undefined,
  countdown: 0,
})
let pollTimer: ReturnType<typeof setTimeout> | undefined
let countdownTimer: ReturnType<typeof setInterval> | undefined
let pollUntil = 0
// Bumped whenever watching starts or stops: a request that comes back later belongs to an old session.
let session = 0
let polling = false

async function fetchActivity(): Promise<ActivityPage> {
  return await $fetch<ActivityPage>(`/api/agent-activity/${encodeURIComponent(activityKey.value!)}`, { query: { limit: 1 } })
}

async function generate() {
  requesting.value = true
  requestError.value = null
  try {
    const response = await $fetch<{ key: string; activityKey: string | null }>('/api/user-key', { method: 'POST', body: { email: email.value } })
    // Only now: a key is shown once, so a failed request must not take the previous one away.
    resetSetup()
    key.value = response.key
    activityKey.value = response.activityKey
  } catch (error: unknown) {
    const status = (error as { statusCode?: number }).statusCode
    requestError.value = status === 400
      ? 'Sprawdź adres e-mail — wygląda na nieprawidłowy.'
      : status === 429 || status === 503
        ? 'Zbyt wiele prób. Spróbuj ponownie za kilka minut.'
        : 'Nie udało się wygenerować adresu. Sprawdź połączenie i spróbuj ponownie.'
  } finally {
    requesting.value = false
  }
}

function resetSetup() {
  stopWatching()
  key.value = null
  activityKey.value = null
  copied.value = null
  urlCopied.value = false
  assistant.value = null
  step.value = 0
  usage.state = 'idle'
}

const copyTexts = {
  url: () => url.value,
  history: () => historyUrl.value,
  name: () => CONNECTOR_NAME,
  instruction: () => INSTRUCTION,
  question: () => TRY_QUESTION,
}

async function copy(what: keyof typeof copyTexts) {
  try {
    await navigator.clipboard.writeText(copyTexts[what]())
    copied.value = what
    if (what === 'url') urlCopied.value = true
  } catch {
    toast.add({ title: 'Nie udało się skopiować', description: 'Zaznacz tekst i skopiuj go ręcznie (Ctrl+C).', color: 'error' })
    // The user copies by hand: the next step must not stay locked behind the clipboard.
    if (what === 'url') urlCopied.value = true
  }
}

function selectAll(event: FocusEvent) {
  (event.target as HTMLInputElement).select()
}

async function choose(id: Assistant) {
  assistant.value = id
  step.value = 0
  await nextTick()
  stepsCard.value?.$el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

async function tryIt() {
  window.open(tryUrl(assistant.value!), '_blank', 'noopener')
  if (!activityKey.value) return // LB keeps no history: there is nothing to watch
  const started = startWatching()
  let baseline: string | null | undefined
  try {
    baseline = newestEventAt(await fetchActivity())
  } catch {
    baseline = undefined // read again by the first poll
  }
  if (started === session && usage.baseline === undefined) usage.baseline = baseline
}

function startWatching(baseline?: string | null): number {
  stopWatching()
  usage.baseline = baseline
  usage.state = 'waiting'
  pollUntil = Date.now() + POLL_LIMIT_MS
  schedulePoll()
  return session
}

function schedulePoll() {
  clearTimeout(pollTimer)
  pollTimer = setTimeout(poll, POLL_MS)
}

async function poll() {
  if (usage.state !== 'waiting' || polling) return
  if (Date.now() > pollUntil) {
    usage.state = 'timeout'
    return
  }
  // In the background the user is in the chat: check as soon as they come back instead.
  if (document.visibilityState === 'hidden') return
  const current = session
  polling = true
  try {
    const page = await fetchActivity()
    if (current !== session || usage.state !== 'waiting') return
    if (usage.baseline === undefined) {
      usage.baseline = newestEventAt(page) // the baseline read of "Wypróbuj" failed: this is it
    } else if (hasNewActivity(page, usage.baseline)) {
      succeed()
      return
    }
  } catch {
    // a passing network error: keep waiting
  } finally {
    polling = false
  }
  if (current === session) schedulePoll()
}

function onVisibilityChange() {
  if (document.visibilityState === 'visible' && usage.state === 'waiting') {
    clearTimeout(pollTimer)
    poll()
  }
}

function succeed() {
  if (usage.state === 'done') return
  stopCountdown()
  usage.state = 'done'
  usage.countdown = REDIRECT_SECONDS
  countdownTimer = setInterval(() => {
    usage.countdown--
    if (usage.countdown <= 0) {
      stopCountdown()
      openActivity()
    }
  }, 1000)
}

function stopCountdown() {
  clearInterval(countdownTimer)
  usage.countdown = 0
}

function stopWatching() {
  session++
  clearTimeout(pollTimer)
  stopCountdown()
}

function openActivity() {
  // navigateTo, not a link: the code must not sit in an href (session replays record attributes).
  if (activityKey.value) navigateTo(`/asystent/${activityKey.value}`)
}

onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange))
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange)
  stopWatching()
})
</script>
