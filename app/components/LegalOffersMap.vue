<template>
  <div class="w-[90vw] mx-auto py-4 md:py-6 relative" style="height: calc(100vh - 325px);">
    <MapboxMap
        ref="mapRef"
        map-id="legalOffersMap"
        style="position: absolute; top: 0; bottom: 0; width: 100%; height: 100%; z-index: 1;"
        :options="{
              style: 'mapbox://styles/mapbox/light-v11',
              center: [19.0, 52.0],
              zoom: 6
            }"
        @styleload="onStyleLoad"
    >
      <MapboxSource
          source-id="legal-offers"
          :source="geojsonSource"
      />

      <MapboxLayer
          :layer="clusterLayer"
          @click="onClusterClick"
      />

      <MapboxLayer
          :layer="clusterCountLayer"
      />

      <MapboxLayer
          :layer="unclusteredPointLayer"
          @click="onMarkerClick"
      />

      <MapboxNavigationControl/>
      <MapboxFullscreenControl/>
    </MapboxMap>

    <!-- Offer Details Popup -->
    <UCard
        v-if="selectedOffer"
        class="absolute z-10 w-[min(400px,90vw)]"
        style="top: 20px; right: 20px;"
    >
      <template #header>
        <div class="flex items-start justify-between gap-3">
          <h3 class="text-xl font-semibold text-highlighted">
            {{ selectedOffer.title }}
          </h3>
          <UButton
              icon="i-lucide-x"
              color="neutral"
              variant="ghost"
              size="xs"
              @click="selectedOffer = null"
          />
        </div>
      </template>

      <div class="space-y-4">
        <div class="flex items-start gap-2">
          <UIcon name="i-lucide-map-pin" class="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0"/>
          <div>
            <p class="text-sm font-medium text-default">Lokalizacja</p>
            <p class="text-sm text-highlighted">{{ selectedOffer.placeName }}</p>
          </div>
        </div>

        <div class="flex items-start gap-2">
          <UIcon name="i-lucide-calendar" class="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0"/>
          <div>
            <p class="text-sm font-medium text-default">Data</p>
            <p class="text-sm text-highlighted">{{ selectedOffer.date }}</p>
          </div>
        </div>

        <div class="pt-2 border-t border-default">
          <p class="text-sm font-medium text-default mb-1">Opis</p>
          <p class="text-sm text-muted">{{ selectedOffer.description }}</p>
        </div>
      </div>

      <template #footer>
        <UButton
            color="primary"
            class="w-full"
            :loading="isSending"
            @click="applyForOffer"
        >
          Aplikuj na zlecenie
        </UButton>
      </template>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { offerGetOfferEmail, offerListMapOffers } from "@/client/index.ts";

defineOptions({ name: 'LegalOffersMap' })

const mapRef = ref<any>(null)
const selectedOffer = ref<any>(null)
const isSending = ref(false)
const legalOffers = ref<any[]>([])

const fetchOffers = async () => {
  try {
    const response = await offerListMapOffers()
    const items = response?.data ?? []

    const coordMap = new Map<string, number>()

    legalOffers.value = items.map((o) => {
      const lat = parseFloat(o.coordinates?.lat || '')
      const lon = parseFloat(o.coordinates?.lon || '')
      let finalLon = isFinite(lon) ? lon : 0
      let finalLat = isFinite(lat) ? lat : 0

      const coordKey = `${finalLat},${finalLon}`

      if (coordMap.has(coordKey)) {
        const count = coordMap.get(coordKey)!
        coordMap.set(coordKey, count + 1)

        const angle = (count * 137.5) * (Math.PI / 180)
        const offset = 0.001 * (1 + count * 0.3)
        finalLon += offset * Math.cos(angle)
        finalLat += offset * Math.sin(angle)
      } else {
        coordMap.set(coordKey, 1)
      }

      return {
        id: o.uuid,
        title: o.title || o.place_name || '',
        placeName: o.place_name || '',
        description: o.description || '',
        coordinates: [finalLon, finalLat],
        date: o.date || '',
      }
    })
  } catch (e) {
    console.error('Nie udało się pobrać ofert dla mapy', e)
    legalOffers.value = []
  }
}

const geojsonSource = computed(() => ({
  type: 'geojson',
  data: {
    type: 'FeatureCollection',
    features: legalOffers.value.map(offer => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: offer.coordinates
      },
      properties: {
        id: offer.id,
        placeName: offer.placeName,
        description: offer.description
      }
    }))
  },
  cluster: true,
  clusterMaxZoom: 14,
  clusterRadius: 50
}))

const clusterLayer = {
  id: 'clusters',
  type: 'circle',
  source: 'legal-offers',
  filter: ['has', 'point_count'],
  paint: {
    'circle-color': [
      'step',
      ['get', 'point_count'],
      '#3b82f6',
      5,
      '#8b5cf6',
      10,
      '#ec4899'
    ],
    'circle-radius': [
      'step',
      ['get', 'point_count'],
      20,
      5,
      30,
      10,
      40
    ],
    'circle-opacity': 0.8
  }
}

const clusterCountLayer = {
  id: 'cluster-count',
  type: 'symbol',
  source: 'legal-offers',
  filter: ['has', 'point_count'],
  layout: {
    'text-field': '{point_count_abbreviated}',
    'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
    'text-size': 12
  },
  paint: {
    'text-color': '#ffffff'
  }
}

const unclusteredPointLayer = {
  id: 'unclustered-point',
  type: 'circle',
  source: 'legal-offers',
  filter: ['!', ['has', 'point_count']],
  paint: {
    'circle-color': '#3b82f6',
    'circle-radius': 8,
    'circle-stroke-width': 2,
    'circle-stroke-color': '#ffffff'
  }
}

const onStyleLoad = () => {
  console.log('Map style loaded')
}

const onMarkerClick = (event: any) => {
  const props = event.features[0].properties
  selectedOffer.value = legalOffers.value.find(offer => offer.id === props.id)
}

const onClusterClick = (event: any) => {
  if (mapRef.value?.mapInstance) {
    const features = event.features
    const clusterId = features[0].properties.cluster_id
    const coordinates = features[0].geometry.coordinates

    const source = mapRef.value.mapInstance.getSource('legal-offers')
    source.getClusterExpansionZoom(clusterId, (err: any, zoom: number) => {
      if (err) return

      mapRef.value.mapInstance.easeTo({
        center: coordinates,
        zoom: zoom
      })
    })
  }
}

const applyForOffer = async () => {
  const offer = selectedOffer.value
  if (!offer) return

  if (isSending.value) return

  // @ts-ignore
  if (typeof umTrackEvent === 'function') {
    // @ts-ignore
    umTrackEvent('show-email', { offer: offer.id })
  }

  isSending.value = true
  try {
    const response = await offerGetOfferEmail({
      path: { offer_uuid: offer.id }
    })

    const email = response?.data?.email

    if (!email) {
      // @ts-ignore
      useToast().add({
        title: "Błąd",
        description: "Nie udało się pobrać adresu e-mail.",
        color: "error"
      })
      return
    }

    const subject = `Zastępstwo procesowe ${offer.placeName ?? ''}`
    const body = `Dzień dobry,\n\nPiszę w sprawie zastępstwa ${offer.placeName ?? ''}.\n\n`

    const encodedSubject = encodeURIComponent(subject)
    const encodedBody = encodeURIComponent(body)

    window.location.href = `mailto:${email}?subject=${encodedSubject}&body=${encodedBody}`
  } catch (e) {
    console.error(e)
    // @ts-ignore
    useToast().add({
      title: "Błąd",
      description: "Wystąpił błąd podczas pobierania adresu e-mail.",
      color: "error"
    })
  } finally {
    isSending.value = false
  }
}

onMounted(() => {
  fetchOffers()
})
</script>
