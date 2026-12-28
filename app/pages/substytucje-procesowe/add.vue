<template>
  <UContainer>
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div class="mb-8">
        <h1 class="flex items-center text-3xl font-bold mb-2 gap-4">
          <UButton icon="i-lucide-arrow-left" to="/substytucje-procesowe" variant="outline">wróć</UButton>
          <span class="flex-1">Stwórz post o substytucji procesowej w kilka sekund!</span>
        </h1>
        <p class="text-gray-600 dark:text-gray-400">Skorzystaj z prostego generatora postów na Facebooka, aby w kilka
          chwil utworzyć profesjonalne ogłoszenie o substytucji procesowej. Wypełnij krótki formularz, a my przygotujemy
          gotowy post z odpowiednim formatowaniem — idealny do publikacji w grupach prawniczych.</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <!-- Left Column - Form -->
        <div>
          <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm px-6 py-4">
            <UForm
                ref="formRef"
                :schema="validationSchema"
                :state="formData"
                @submit="handleSubmit"
                @error="handleFormError"
            >
              <RawOfferFormFields
                  v-model:form-data="formData"
                  v-model:facility-search="facilitySearch"
                  :facilities="facilities"
                  :is-loading-facilities="isLoadingFacilities"
                  v-model:city-search="citySearch"
                  :cities="cities"
                  :is-loading-cities="isLoadingCities"
                  :legal-roles="legalRoles"
                  :require-fields="true"
                  roles-field-group-class="flex-wrap"
                  roles-button-class="mb-2"
                  :is-submitting="isSubmitting"
                  submit-label="Dodaj ofertę"
                  submit-loading-label="Dodawanie..."
                  submit-icon="i-lucide-plus"
                  submit-size="lg"
                  submit-class="w-full"
                  reset-label="Wyczyść formularz"
                  reset-icon="i-lucide-refresh-cw"
                  reset-size="lg"
                  reset-class="w-full"
                  actions-class="flex flex-col gap-3 pt-4"
                  :show-date-description="true"
                  :on-set-place-category="setPlaceCategory"
                  :on-toggle-role="toggleRole"
                  :on-reset="resetForm"
              />
            </UForm>
          </div>

          <!-- Success Message -->
          <div
              v-if="showSuccessMessage"
              class="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 mt-6"
          >
            <div class="flex items-center">
              <UIcon name="i-lucide-check-circle" class="text-green-600 dark:text-green-400 mr-3" size="20"/>
              <div>
                <h3 class="font-semibold text-green-800 dark:text-green-100">Oferta została dodana pomyślnie!</h3>
                <p class="text-green-700 dark:text-green-200 text-sm mt-1">
                  <template v-if="emailSent">Link do zarządzania ofertą został wysłany na Twój adres e-mail ({{ formData.email }}). Możesz tam sprawdzić status swojej oferty lub ją wycofać.</template>
                  <template v-else>Oferta jest widoczna, ale nie udało się wysłać e-maila z linkiem do zarządzania. Aby ją zmienić lub wycofać, napisz na info@subaro.pl.</template>
                </p>
              </div>
            </div>
            <div class="mt-3 flex gap-2">
              <UButton
                  size="sm"
                  color="success"
                  variant="outline"
                  icon="i-lucide-plus"
                  @click="resetForm"
              >
                Dodaj kolejną
              </UButton>
              <UButton
                  size="sm"
                  color="success"
                  variant="outline"
                  to="/substytucje-procesowe"
                  icon="i-lucide-list"
              >
                Powrót do listy
              </UButton>
            </div>
          </div>
        </div>

        <!-- Right Column - Preview -->
        <div class="lg:sticky lg:top-4 lg:self-start">
          <SubstitutionOfferGenerator
              :form-data="formData"
              :additional-data="{
                legalRoles,
                facilitySearch,
                citySearch,
                isLoadingFacilities,
                isLoadingCities,
                isSubmitting,
                facilities
              }"
          />
        </div>
      </div>
    </div>
  </UContainer>
</template>

<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import * as yup from 'yup'
import {offerCreateOffer} from "@/client/index.ts"
import {useFacilitiesLookup} from "@/composables/useFacilitiesLookup"
import {useCitiesLookup} from "@/composables/useCitiesLookup"
import {useLegalRoles} from "@/composables/useLegalRoles"
import {createRawOfferFormData, useRawOfferForm} from "@/composables/useRawOfferForm"
import {buildCreatePayload} from "@/utils/offerForm"
import {apiErrorText} from "@/utils/apiError"
import RawOfferFormFields from "@/components/RawOfferFormFields.vue"

// ====================
// CONSTANTS & SETUP
// ====================
const toast = useToast()

// ====================
// VALIDATION SCHEMA
// ====================
const validationSchema = computed(() => {
  const baseSchema = {
    placeCategory: yup.string().required('Wybierz kategorię').oneOf(['court', 'other']),
    author: yup.string().required('Autor jest wymagany').max(100),
    description: yup.string().required('Opis jest wymagany').max(1000),
    email: yup.string().email('Nieprawidłowy format email').required('Email jest wymagany').max(128),
    roles: yup.array().of(yup.string()),
    date: yup.string().nullable(),
    hour: yup.string().nullable(),
    invoiceRequired: yup.boolean()
  }

  // @ts-ignore
  if (formData.value.placeCategory === 'court') {
    return yup.object({
      ...baseSchema,
      facility: yup.object({
        label: yup.string().required(),
        value: yup.string().required()
      }).required('Wybierz placówkę')
    })
  // @ts-ignore
  } else if (formData.value.placeCategory === 'other') {
    return yup.object({
      ...baseSchema,
      place: yup.string().required('Podaj nazwę miejsca'),
      city: yup.object({
        label: yup.string().required(),
        value: yup.string().required()
      }).required('Wybierz miasto')
    })
  }

  return yup.object(baseSchema)
})

// ====================
// REACTIVE STATE
// ====================
const isSubmitting = ref(false)
const showSuccessMessage = ref(false)
const emailSent = ref(false)

// Form data with proper initial values
const formData = ref(createRawOfferFormData())

const {
  facilitySearch,
  facilities,
  isLoadingFacilities,
  searchFacilities
} = useFacilitiesLookup()

const {
  citySearch,
  cities,
  isLoadingCities,
  searchCities
} = useCitiesLookup()

const {
  legalRoles,
  isLoadingRoles,
  fetchLegalRoles
} = useLegalRoles({
  onError: () => {
    toast.add({
      title: 'Błąd',
      description: 'Nie udało się pobrać ról prawnych',
      color: 'error'
    })
  }
})

// ====================
// FORM METHODS
// ====================
const {setPlaceCategory, resetForm} = useRawOfferForm({
  formData,
  facilitySearch,
  facilities,
  citySearch,
  cities,
  showSuccessMessage
})

const toggleRole = (roleValue) => {
  const currentRoles = formData.value.roles
  if (currentRoles.includes(roleValue)) {
    formData.value.roles = currentRoles.filter(r => r !== roleValue)
  } else {
    formData.value.roles = [...currentRoles, roleValue]
  }
}

// ====================
// FORM HANDLERS
// ====================
const handleSubmit = async (event) => {
  isSubmitting.value = true
  showSuccessMessage.value = false

  try {
    const createData = buildCreatePayload(event.data, {
      source: 'user'
    })
    const {data} = await offerCreateOffer({
      throwOnError: true, // the client returns errors by default, and the form would report success
      body: createData
    })

    emailSent.value = data?.email_sent === true
    showSuccessMessage.value = true

    toast.add({
      title: 'Sukces',
      description: 'Oferta została dodana pomyślnie',
      color: 'success'
    })

    // Scroll to success message
    setTimeout(() => {
      const successElement = document.querySelector('.bg-green-50')
      successElement?.scrollIntoView({behavior: 'smooth', block: 'center'})
    }, 100)

  } catch (error) {
    console.error('Form submission error:', error)
    toast.add({
      title: 'Błąd',
      description: apiErrorText(error, 'Błąd podczas dodawania oferty'),
      color: 'error'
    })
  } finally {
    isSubmitting.value = false
  }
}

const handleFormError = (event) => {
  const element = document.getElementById(event.errors[0].id)
  element?.focus()
  element?.scrollIntoView({behavior: 'smooth', block: 'center'})
}

// ====================
// WATCHERS
// ====================
watch(facilitySearch, (searchTerm) => {
  searchFacilities(searchTerm)
})

watch(citySearch, (searchTerm) => {
  searchCities(searchTerm)
})

// ====================
// LIFECYCLE
// ====================
onMounted(() => {
  fetchLegalRoles()
})

// ====================
// META
// ====================
definePageMeta({
  title: 'Dodaj ofertę'
})

usePageSeo({
  title: 'Dodaj ogłoszenie – substytucje + post na Facebooka',
  description: 'Opublikuj ogłoszenie o substytucji procesowej i automatycznie wygeneruj post na Facebooka. Szybko, skutecznie, bez formalności.'
})
</script>
