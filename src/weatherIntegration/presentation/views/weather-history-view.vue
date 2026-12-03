<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { useWeatherStore } from '@/weatherIntegration/application/weather.store.js'

const { t } = useI18n()
const router = useRouter()
const weatherStore = useWeatherStore()

const dateRange = ref(null)
const alertLevel = ref(null)

const alertLevelOptions = computed(function () {
  return [
    { label: t('weather.alertLevel.FAVORABLE'), value: 'FAVORABLE' },
    { label: t('weather.alertLevel.MEDIUM'), value: 'MEDIUM' },
    { label: t('weather.alertLevel.HIGH'), value: 'HIGH' }
  ]
})

/**
 * Turns the selected filters into the query the backend expects.
 * The date range covers whole days: from the start of the first day to the end of the last one.
 *
 * @returns {{ from?: string, to?: string, alertLevel?: string }}
 */
function buildFilters() {
  const filters = {}

  if (alertLevel.value) {
    filters.alertLevel = alertLevel.value
  }

  if (Array.isArray(dateRange.value) && dateRange.value[0]) {
    const from = new Date(dateRange.value[0])
    from.setHours(0, 0, 0, 0)
    filters.from = from.toISOString()

    const lastDay = dateRange.value[1] ?? dateRange.value[0]
    const to = new Date(lastDay)
    to.setHours(23, 59, 59, 999)
    filters.to = to.toISOString()
  }

  return filters
}

function loadRecords() {
  weatherStore.loadWeatherRecords(buildFilters())
}

function clearFilters() {
  dateRange.value = null
  alertLevel.value = null
}

/**
 * @param {string} value - ISO date returned by the backend.
 * @returns {string} The date as dd/mm/yyyy · hh:mm in local time.
 */
function formatDate(value) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${day}/${month}/${date.getFullYear()} · ${hours}:${minutes}`
}

/**
 * @param {string} level - FAVORABLE, MEDIUM or HIGH.
 * @returns {string} The PrimeVue tag severity for that level.
 */
function tagSeverity(level) {
  if (level === 'HIGH') {
    return 'danger'
  }

  if (level === 'MEDIUM') {
    return 'warn'
  }

  return 'success'
}

function goToMission(record) {
  router.push({ name: 'mision-monitoreo', params: { id: record.missionId } })
}

watch([dateRange, alertLevel], loadRecords)

onMounted(loadRecords)
</script>

<template>
  <div class="view-container">
    <div class="header-section">
      <div>
        <h1 class="view-title">{{ t('weather.history.title') }}</h1>
        <p class="view-subtitle">{{ t('weather.history.subtitle') }}</p>
      </div>
    </div>

    <div class="filters">
      <pv-datepicker
        v-model="dateRange"
        selection-mode="range"
        date-format="dd/mm/yy"
        :manual-input="false"
        :placeholder="t('weather.history.dateRange')"
        show-icon
        class="filter-field"
      />

      <pv-select
        v-model="alertLevel"
        :options="alertLevelOptions"
        option-label="label"
        option-value="value"
        :placeholder="t('weather.history.alertLevel')"
        show-clear
        class="filter-field"
      />

      <pv-button
        :label="t('weather.history.clearFilters')"
        icon="pi pi-filter-slash"
        severity="secondary"
        text
        @click="clearFilters"
      />
    </div>

    <pv-message v-if="weatherStore.recordsError" severity="error" :closable="false">
      {{ weatherStore.recordsError }}
    </pv-message>

    <pv-datatable
      v-else
      :value="weatherStore.weatherRecords"
      :loading="weatherStore.loadingRecords"
      data-key="id"
      paginator
      :rows="10"
      striped-rows
      class="history-table"
    >
      <template #empty>
        <div class="history-empty">
          <i class="pi pi-cloud"></i>
          <p>{{ t('weather.history.empty') }}</p>
        </div>
      </template>

      <pv-column field="missionCode" :header="t('weather.history.mission')" />

      <pv-column field="parcelName" :header="t('weather.history.parcel')" />

      <pv-column :header="t('weather.history.recordedAt')">
        <template #body="{ data }">
          {{ formatDate(data.recordedAt) }}
        </template>
      </pv-column>

      <pv-column :header="t('weather.temperature')">
        <template #body="{ data }">
          {{ data.temperature }} °C
        </template>
      </pv-column>

      <pv-column :header="t('weather.humidity')">
        <template #body="{ data }">
          {{ data.humidity }} %
        </template>
      </pv-column>

      <pv-column :header="t('weather.wind')">
        <template #body="{ data }">
          {{ data.windSpeed }} km/h
        </template>
      </pv-column>

      <pv-column :header="t('weather.precipitation')">
        <template #body="{ data }">
          {{ data.precipitation }} mm
        </template>
      </pv-column>

      <pv-column :header="t('weather.precipitationProbability')">
        <template #body="{ data }">
          {{ data.precipitationProbability }} %
        </template>
      </pv-column>

      <pv-column :header="t('weather.history.status')">
        <template #body="{ data }">
          <pv-tag
            :value="t('weather.alertLevel.' + data.alertLevel)"
            :severity="tagSeverity(data.alertLevel)"
          />
        </template>
      </pv-column>

      <pv-column>
        <template #body="{ data }">
          <pv-button
            :label="t('weather.history.seeMission')"
            icon="pi pi-external-link"
            text
            @click="goToMission(data)"
          />
        </template>
      </pv-column>
    </pv-datatable>
  </div>
</template>

<style scoped>
.view-container {
  width: 100%;
}

.header-section {
  margin-bottom: 2rem;
}

.view-title {
  font-size: 1.85rem;
  font-weight: 800;
  color: var(--p-text-color);
  margin: 0 0 0.5rem 0;
}

.view-subtitle {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--p-text-color);
  opacity: 0.65;
  margin: 0;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.filter-field {
  min-width: 15rem;
}

.history-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 2rem 1rem;
  color: var(--p-text-color);
  opacity: 0.7;
}

.history-empty i {
  font-size: 2.5rem;
}

.history-empty p {
  margin: 0;
  font-weight: 600;
}

@media (max-width: 640px) {
  .header-section {
    margin-bottom: 1.25rem;
  }

  .view-title {
    font-size: 1.5rem;
  }

  .view-subtitle {
    font-size: 0.95rem;
  }

  .filter-field {
    width: 100%;
  }
}
</style>
