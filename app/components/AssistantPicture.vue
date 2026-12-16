<script setup lang="ts">
/**
 * A picture of the /asystent wizard. On narrow screens the whole screenshot would shrink
 * to unreadable text, so it shows the area around the "click here" frames enlarged
 * (app/utils/assistantFocus.json, made by scripts/asystent_svgs.py), with a switch to
 * the whole picture.
 */
import focusAreas from '~/utils/assistantFocus.json'

const props = defineProps<{ image: string; alt: string }>()

interface FocusArea { x: number; y: number; w: number; h: number; width: number; height: number }

const src = computed(() => `/asystent/${props.image}`)
const area = computed(() => (focusAreas as Record<string, FocusArea>)[props.image] ?? null)
const whole = ref(false)
watch(() => props.image, () => { whole.value = false })

const percent = (value: number) => `${(value * 100).toFixed(3)}%`
const cropBox = computed(() => area.value && { aspectRatio: `${area.value.w} / ${area.value.h}` })
const cropImage = computed(() => area.value && {
  width: percent(area.value.width / area.value.w),
  left: percent(-area.value.x / area.value.w),
  top: percent(-area.value.y / area.value.h),
})
</script>

<template>
  <figure>
    <div
      v-if="area && !whole"
      class="sm:hidden relative overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800"
      :style="cropBox!"
    >
      <img :src="src" :alt="alt" class="absolute max-w-none" :style="cropImage!" loading="lazy">
    </div>
    <img
      :src="src"
      :alt="alt"
      class="w-full rounded-lg border border-gray-200 dark:border-gray-800"
      :class="{ 'hidden sm:block': area && !whole }"
      loading="lazy"
    >
    <figcaption v-if="area" class="sm:hidden mt-2 flex justify-between text-sm">
      <UButton variant="link" class="p-0" :icon="whole ? 'i-lucide-zoom-in' : 'i-lucide-maximize'" @click="whole = !whole">
        {{ whole ? 'Powiększ ważny fragment' : 'Pokaż cały ekran' }}
      </UButton>
      <UButton variant="link" class="p-0" :to="src" target="_blank" trailing-icon="i-lucide-external-link">Otwórz</UButton>
    </figcaption>
  </figure>
</template>
