<template>
  <UCard class="p-1 my-3 space-y-3">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <!-- left section -->
      <div class="flex items-center gap-2">
        <span class="font-medium text-lg">{{ offer.author }}</span>
        <UButton
            v-if="offer.author_uid"
            :href="offer.author_uid"
            target="_blank"
            size="md"
            variant="ghost"
        >
          <Icon name="lucide:external-link" class="w-4 h-4" />
        </UButton>
      </div>

      <!-- right section: badges -->
      <div class="flex items-center gap-2">
        <UBadge :color="statusColor" variant="subtle" size="lg">{{ offer.status }}</UBadge>
      </div>
    </div>

    <!-- Description / Raw text -->
    <p class="text-md text-default py-3">
      {{ offer.description || truncate(offer.raw_data, 250) }}
    </p>

    <!-- Place, date, roles -->
    <div class="flex flex-wrap gap-3 text-md">
      <div v-if="offer.place" class="flex items-center gap-1">
        <Icon name="lucide:map-pin" class="w-4 h-4" />
        <span>{{ offer.place.name }}</span>
      </div>

      <div v-if="offer.date || offer.hour" class="flex items-center gap-1">
        <Icon name="lucide:calendar" class="w-4 h-4" />
        <span>
          {{ offer.date || 'Brak daty' }}
          <span v-if="offer.hour">, {{ offer.hour }}</span>
        </span>
      </div>

      <div v-if="offer.legal_roles && offer.legal_roles.length" class="flex flex-wrap gap-1">
        <UBadge
            v-for="role in offer.legal_roles"
            :key="role.uuid"
            color="primary"
            variant="soft"
        >
          {{ role.name }}
        </UBadge>
      </div>
    </div>

    <!-- Links -->
    <div class="flex gap-2 mt-2">
      <UButton
          v-if="offer.offer_uid"
          :href="offer.offer_uid"
          target="_blank"
          size="md"
          variant="outline"
          icon="i-lucide-link"
      >
        Zobacz ofertę
      </UButton>
      <UButton icon="i-lucide-trash-2" color="error" @click="rejectOffer(offer.uuid)">Odrzuć</UButton>
      <UButton icon="i-lucide-pencil" :to="`/raw/${offer.uuid}`">Edytuj</UButton>
    </div>

    <!-- Metadata -->
    <div class="text-md text-muted mt-3">
      Dodano: {{ new Date(offer.added_at).toLocaleString() }} · Źródło: {{ offer.source }}
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {offerUpdateOffer} from "~/client";
import {adminApi} from "~/utils/adminApi"

const props = defineProps<{
  offer: any
}>()

const emit = defineEmits<{
  offerUpdated: []
}>()

const toast = useToast()

const statusColor = computed(() => {
  switch (props.offer.status) {
    case 'new': return 'info'
    case 'accepted': return 'success'
    case 'active': return 'primary'
    case 'rejected': return 'error'
    case 'spam': return 'warning'
    default: return 'neutral'
  }
})

function truncate(text: string, length: number) {
  return text && text.length > length ? text.substring(0, length) + '…' : text
}

const rejectOffer = async (uuid: string) => {
  try {
    await offerUpdateOffer({
      throwOnError: true, // the client returns errors by default, and the form would report success
      ...adminApi,
      path: {offer_uuid: uuid},
      body: {status: 'rejected'}
    })

    // Emit event to parent to refresh the list
    emit('offerUpdated')
  } catch (error) {
    console.error('Error rejecting offer:', error)
    toast.add({title: 'Błąd', description: 'Nie udało się odrzucić oferty', color: 'error'})
  }
}
</script>
