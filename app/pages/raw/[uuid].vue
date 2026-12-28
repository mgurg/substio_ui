<template>
  <UContainer>
    <!-- Without the offer the form would be empty, and saving it would overwrite the offer. -->
    <UAlert v-if="loadError" color="error" variant="subtle" icon="i-lucide-circle-alert" title="Błąd" :description="loadError"/>
    <div v-else :class="['grid grid-cols-1 gap-6', offer?.raw_data ? 'md:grid-cols-2' : '']">
      <!-- Left: Offer Details -->
      <div>
        <OfferDetailsView
            :offer="offer"
            :status="offerStatus"
            :is-loading="isLoading"
        >
          <template #after-content>
            <SimilarOffersList :offers="similarOffers"/>
          </template>
        </OfferDetailsView>
      </div>

      <!-- Right: Form -->
      <div>
        <h2 class="text-2xl font-bold mb-4">Formularz</h2>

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
              author-email-class="flex gap-4 items-end"
              date-time-class="flex gap-4 items-end"
              author-input-class="w-72"
              email-input-class="w-72"
              date-input-class="w-64"
              time-input-class="w-36"
              roles-field-group-size="lg"
              roles-field-group-class=""
              :is-submitting="isSubmitting"
              submit-label="Zaktualizuj ofertę"
              submit-loading-label="Zapisywanie..."
              actions-class="flex gap-2"
              :on-set-place-category="setPlaceCategory"
              :on-toggle-role="toggleRole"
              :on-reset="resetForm"
          >
            <template #extraFields>
              <RawOfferStatusPicker v-model="formData.status" />
            </template>
          </RawOfferFormFields>
        </UForm>
      </div>
    </div>
    <!-- Debug Info -->
    <DebugPanel
        v-if="isDevelopment"
        :form-data="formData"
    />
  </UContainer>
</template>

<script setup>
import {useRoute} from 'vue-router'
import {computed, onMounted, ref, watch} from 'vue'
import * as yup from 'yup'
import SimilarOffersList from "~/components/SimilarOffersList.vue";
import OfferDetailsView from "~/components/OfferDetailsView.vue";
import {useFacilitiesLookup} from "@/composables/useFacilitiesLookup"
import {useCitiesLookup} from "@/composables/useCitiesLookup"
import {useLegalRoles} from "@/composables/useLegalRoles"
import RawOfferFormFields from "@/components/RawOfferFormFields.vue"
import RawOfferStatusPicker from "@/components/RawOfferStatusPicker.vue"
import {buildUpdatePayload, mapCityOption, mapFacilityOption} from "@/utils/offerForm"
import {adminApi} from "@/utils/adminApi"
import {apiErrorText} from "@/utils/apiError"
import {
  offerGetRawOffer,
  offerGetSimilarOffersByUser,
  offerUpdateOffer,
  placeGetCity
} from "@/client/index.ts"

// ====================
// CONSTANTS & SETUP
// ====================
const route = useRoute()
const toast = useToast()
const uuid = route.params.uuid
const isDevelopment = process.env.NODE_ENV === 'development'

// ====================
// VALIDATION SCHEMA
// ====================
const validationSchema = computed(() => {
  const baseSchema = {
    status: yup.string().required('Wybierz status').oneOf(['imported', 'new', 'draft', 'spam', 'postponed', 'accepted', 'rejected', 'active']),
    placeCategory: yup.string().required('Wybierz kategorię').oneOf(['court', 'other']),
    author: yup.string(),
    description: yup.string().required(),
    email: yup.string().email('Nieprawidłowy format email').nullable(),
    roles: yup.array().of(yup.string()),
    date: yup.string().nullable(),
    hour: yup.string().nullable(),
    invoiceRequired: yup.boolean()
  }

  if (formData.value.placeCategory === 'court') {
    return yup.object({
      ...baseSchema,
      placeType: yup.string().oneOf(['SR', 'SA', 'SO']).nullable(),
      facility: yup.object({
        label: yup.string().required(),
        value: yup.string().required()
      }).required('Wybierz placówkę')
    })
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
const offer = ref(null)
const loadError = ref('')
const isLoading = ref(false)
const isLoadingSimilar = ref(false)
const similarOffers = ref([])

const isSubmitting = ref(false)

// Form data with proper initial values
const formData = ref({
  status: 'active',
  placeCategory: 'court',
  placeType: null,
  facility: null,
  place: '',
  city: null,
  author: '',
  description: '',
  email: null,
  roles: [],
  date: null,
  hour: null,
  invoiceRequired: false
})

const {
  facilitySearch,
  facilities,
  isLoadingFacilities,
  searchFacilities
} = useFacilitiesLookup({clearOnShort: false})

const {
  citySearch,
  cities,
  isLoadingCities,
  searchCities
} = useCitiesLookup({clearOnShort: false})

const {
  legalRoles,
  isLoadingRoles,
  fetchLegalRoles
} = useLegalRoles()


const offerStatus = ref('')

// ====================
// FORM METHODS
// ====================
const setPlaceCategory = (category) => {
  formData.value.placeCategory = category
  // Reset category-specific fields
  if (category === 'court') {
    formData.value.place = ''
    formData.value.city = null
  } else {
    formData.value.placeType = null
    formData.value.facility = null
  }
}

const toggleRole = (roleValue) => {
  const currentRoles = formData.value.roles
  if (currentRoles.includes(roleValue)) {
    formData.value.roles = currentRoles.filter(r => r !== roleValue)
  } else {
    formData.value.roles = [...currentRoles, roleValue]
  }
}

const resetForm = () => {
  formData.value = {
    status: 'active',
    placeCategory: 'court',
    placeType: null,
    facility: null,
    place: '',
    city: null,
    author: '',
    description: '',
    email: null,
    roles: [],
    date: null,
    hour: null,
    invoiceRequired: false
  }
  facilitySearch.value = ''
  citySearch.value = ''
  facilities.value = []
  cities.value = []
}

// ====================
// API METHODS
// ====================
const fetchOffer = async () => {
  isLoading.value = true
  loadError.value = ''
  try {
    const response = await offerGetRawOffer({
      ...adminApi,
      throwOnError: true,
      path: {offer_uuid: uuid}
    })

    if (response.data) {
      offer.value = response.data
      await populateFormWithOfferData(response.data)
    }
  } catch (error) {
    console.error('Error fetching offer:', error)
    loadError.value = apiErrorText(error, 'Nie udało się pobrać danych oferty')
  } finally {
    isLoading.value = false
  }
}


const fetchSimilarOffers = async () => {
  isLoadingSimilar.value = true
  try {
    const response = await offerGetSimilarOffersByUser({
      ...adminApi,
      throwOnError: true,
      path: {offer_uuid: uuid}
    })

    if (response.data) {
      similarOffers.value = response.data
    }
  } catch (error) {
    console.error('Error fetching similar offers:', error)
  } finally {
    isLoadingSimilar.value = false
  }
}

const getCityByUuid = async (cityUuid) => {
  try {
    const response = await placeGetCity({
      path: {city_uuid: cityUuid}
    })
    return response.data
  } catch (error) {
    console.error('Error fetching city by UUID:', error)
    return null
  }
}

// ====================
// FORM HANDLERS
// ====================
const handleSubmit = async (event) => {
  isSubmitting.value = true

  try {
    const updateData = buildUpdatePayload(event.data)

    await offerUpdateOffer({
      throwOnError: true, // the client returns errors by default, and the form would report success
      ...adminApi,
      path: {offer_uuid: uuid},
      body: updateData
    })

    toast.add({
      title: 'Sukces',
      description: 'Oferta została zaktualizowana pomyślnie',
      color: 'success'
    })
    await fetchOffer()
  } catch (error) {
    console.error('Form submission error:', error)
    toast.add({
      title: 'Błąd',
      description: apiErrorText(error, 'Błąd podczas aktualizacji oferty'),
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
// UTILITY METHODS
// ====================
const populateFormWithOfferData = async (offerData) => {
  if (offerData.status) formData.value.status = offerData.status
  if (offerData.author) formData.value.author = offerData.author
  if (offerData.description) formData.value.description = offerData.description
  if (offerData.email) formData.value.email = offerData.email
  if (offerData.date) formData.value.date = offerData.date
  if (offerData.hour) {
    // Convert HH:MM:SS to HH:MM for time input
    const hourStr = String(offerData.hour).trim()
    if (hourStr.length >= 5) {
      formData.value.hour = hourStr.substring(0, 5)
    } else {
      formData.value.hour = hourStr
    }
  }
  formData.value.invoiceRequired = offerData.invoice === true
  offerStatus.value = offerData.status

  if (offerData.place) {
    // --- Court branch ---
    formData.value.placeCategory = 'court'

    const placeName = offerData.place.name.toLowerCase()
    if (placeName.includes('rejonowy')) formData.value.placeType = 'SR'
    else if (placeName.includes('apelacyjny')) formData.value.placeType = 'SA'
    else if (placeName.includes('okręgowy')) formData.value.placeType = 'SO'
    const facilityOption = mapFacilityOption(offerData.place)
    formData.value.facility = facilityOption
    facilitySearch.value = offerData.place.name
    facilities.value = [facilityOption]
  } else if (offerData.place_name && !offerData.city && !offerData.city_name) {
    // --- Court branch from place_name (an offer with a city is outside a court) ---
    formData.value.placeCategory = 'court'
    const placeName = offerData.place_name.toLowerCase()
    if (placeName.includes('rejonowy')) formData.value.placeType = 'SR'
    else if (placeName.includes('apelacyjny')) formData.value.placeType = 'SA'
    else if (placeName.includes('okręgowy')) formData.value.placeType = 'SO'

    facilitySearch.value = offerData.place_name
    searchFacilities(offerData.place_name, formData.value.placeType)
  } else if (offerData.city) {
    // --- Other branch ---
    formData.value.placeCategory = 'other'

    if (offerData.place_name) {
      formData.value.place = offerData.place_name
    }
    let cityData = offerData.city


    if (!cityData.voivodeship_name && cityData.uuid) {
      const completeCityData = await getCityByUuid(cityData.uuid)
      if (completeCityData) {
        cityData = completeCityData
      }
    }

    const cityOption = mapCityOption(cityData)
    formData.value.city = cityOption
    citySearch.value = cityData.name
    cities.value = [cityOption]
  } else if (offerData.city_name) {
    // --- Other branch from city_name ---
    formData.value.placeCategory = 'other'
    if (offerData.place_name) {
      formData.value.place = offerData.place_name
    }
    citySearch.value = offerData.city_name
    searchCities(offerData.city_name)
  }

  if (offerData.legal_roles?.length) {
    formData.value.roles = offerData.legal_roles.map(role => role.uuid)
  }
}

// ====================
// WATCHERS
// ====================
watch([facilitySearch, () => formData.value.placeType], ([searchTerm, placeType]) => {
  searchFacilities(searchTerm, placeType)
})

watch(citySearch, (searchTerm) => {
  searchCities(searchTerm)
})

watch(() => formData.value.placeType, (newPlaceType, oldPlaceType) => {
  if (oldPlaceType && newPlaceType !== oldPlaceType) {
    formData.value.facility = null
  }
})

// ====================
// LIFECYCLE
// ====================
onMounted(() => {
  fetchLegalRoles()
  fetchOffer()
  fetchSimilarOffers()
})
</script>
