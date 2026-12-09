<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import SelectionMark from '@/components/base/SelectionMark.vue'
import { computed, ref, watch } from 'vue'
import { config } from '@/config'
import { createDebugTrafficData } from '@/config/debugTraffic'
import { useAccountResource } from '@/composables/useAccountResource'
import { useDisplay } from '@/composables/useDisplay'
import AddOnCard from './AddOnCard.vue'
import {
  bytesPerGigabyte,
  bytesPerMegabyte,
  trafficAxisIntervals,
  trafficAxisStep,
  trafficSlots,
} from '../../utils/trafficChart'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'

const { t, locale, dayAndMonth, gigabyteNumber } = useDisplay()
const preview = import.meta.env.DEV && config.use_debug_traffic_data
const debugTraffic = preview ? createDebugTrafficData() : null
const {
  data: apiData,
  state: apiState,
  retry,
} = useAccountResource(preview ? null : '/subscription/traffic?days=30')

const data = computed(() => debugTraffic ?? apiData.value)
const state = computed(() => (preview ? 'ready' : apiState.value))

const days = computed(() => data.value?.daily)
const summary = computed(() => data.value?.summary)
const megabyteFormatter = computed(
  () => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1 }),
)
const percent = computed(() => {
  const { used_bytes, limit_bytes } = summary.value || {}
  if (!limit_bytes) return 0
  return Math.min(100, Math.round((100 * used_bytes) / limit_bytes))
})
const axisStep = computed(() => trafficAxisStep(days.value))
const chartHeight = computed(() => trafficAxisIntervals * axisStep.value)
const dailyAverage = computed(() => {
  const rows = days.value
  if (!rows?.length) return ''

  const totalBytes = rows.reduce((total, row) => total + row.bytes, 0)
  const averageMb = Math.round(totalBytes / rows.length / bytesPerMegabyte)
  return dayAmount(averageMb * bytesPerMegabyte)
})

const slots = computed(() => trafficSlots(data.value ?? undefined))
const selectedDay = ref('')

watch(days, clearSelectedDay)

function clearSelectedDay() {
  selectedDay.value = ''
}

function gigabyteLabel(bytes) {
  return gigabyteNumber(bytes) + ' ' + t('common_gb')
}

function dayAmount(bytes) {
  if (bytes >= bytesPerGigabyte) return gigabyteLabel(bytes)
  const number = megabyteFormatter.value.format(bytes / bytesPerMegabyte)
  return number + ' ' + t('traffic_units_mb')
}

function barHeight(bytes) {
  return Math.max(1, (100 * bytes) / chartHeight.value) + '%'
}
</script>
<template>
  <div class="account-grid traffic-overview">
    <section v-enter-view class="glass account-panel traffic-period">
      <BaseAsyncNotice v-if="state !== 'ready'" :state="state" @retry="retry">
        <template #loading>
          <CabinetSkeleton layout="usage" />
        </template>
      </BaseAsyncNotice>
      <template v-else-if="summary">
        <div class="usage-ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <defs>
              <linearGradient id="traffic-gradient" x1="0" x2="1" y1="1" y2="0">
                <stop stop-color="#4879ff" />
                <stop offset="1" stop-color="#22cfcb" />
              </linearGradient>
            </defs>
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="#262e44"
              stroke-width="9"
            />
            <circle
              v-if="percent"
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="url(#traffic-gradient)"
              stroke-width="9"
              stroke-linecap="round"
              pathLength="100"
              :stroke-dasharray="percent + ' 100'"
              transform="rotate(-90 50 50)"
            />
          </svg>
          <strong>{{ gigabyteLabel(summary.remaining_bytes) }}</strong>
          <small>{{ t('account_available') }}</small>
        </div>
        <div class="period-details">
          <span class="eyebrow"
            ><i></i
            >{{ t(preview ? 'site_preview' : 'account_traffic_period') }}</span
          >
          <div class="period-values">
            <div class="key-row">
              <span>{{ t('account_used') }}</span>
              <b>{{ gigabyteLabel(summary.used_bytes) }}</b>
            </div>
            <div class="key-row">
              <span>{{ t('account_limit') }}</span>
              <b>{{ gigabyteLabel(summary.limit_bytes) }}</b>
            </div>
            <div v-if="summary.resets_at" class="key-row">
              <span>{{ t('account_traffic_reset') }}</span>
              <b>{{ dayAndMonth(summary.resets_at) }}</b>
            </div>
          </div>
          <progress
            :max="100"
            :value="percent"
            :aria-label="t('usage_stats_used_traffic')"
          />
          <div class="period-caption">
            <small v-if="summary.period_started_at && summary.resets_at"
              >{{ t('usage_stats_from') }}
              {{ dayAndMonth(summary.period_started_at) }} {{ t('top_up_to') }}
              {{ dayAndMonth(summary.resets_at) }}</small
            >
            <small>{{ percent }}%</small>
          </div>
        </div>
      </template>
    </section>
    <AddOnCard kind="add_traffic" />
  </div>
  <section v-enter-view class="glass account-panel daily-traffic">
    <div class="chart-heading">
      <h2>{{ t('account_daily') }}</h2>
      <small v-if="dailyAverage" class="chart-average"
        >{{ t('usage_stats_average') }} {{ dailyAverage }}
        {{ t('usage_stats_per_day') }}</small
      >
    </div>
    <BaseAsyncNotice v-if="state !== 'ready'" :state="state" @retry="retry">
      <template #loading>
        <CabinetSkeleton layout="chart" />
      </template>
    </BaseAsyncNotice>
    <template v-else-if="data?.daily?.length">
      <div class="chart-plot">
        <div class="chart-axis" aria-hidden="true">
          <span v-for="tick in [3, 2, 1, 0]" :key="tick">{{
            dayAmount(tick * axisStep)
          }}</span>
        </div>
        <fieldset
          class="usage-chart"
          :aria-label="t('usage_stats_daily_chart')"
        >
          <template v-for="day in slots" :key="day.date">
            <i
              v-if="day.bytes == null"
              class="unreported"
              aria-hidden="true"
            ></i>
            <label
              v-else
              :style="{
                height: barHeight(day.bytes),
              }"
            >
              <input
                v-model="selectedDay"
                type="radio"
                name="usage-day"
                :value="day.date"
                :aria-label="
                  dayAndMonth(day.date) + ' · ' + dayAmount(day.bytes)
                "
                class="sr-only"
              />
              <i aria-hidden="true"></i>
              <SelectionMark
                v-if="selectedDay === day.date"
                class="chart-selection"
              /><span class="chart-tip" aria-hidden="true"
                ><b>{{ dayAmount(day.bytes) }}</b
                >{{ dayAndMonth(day.date) }}</span
              >
            </label>
          </template>
        </fieldset>
      </div>
      <div class="chart-dates">
        <time>{{ dayAndMonth(slots[0].date) }}</time>
        <time v-if="data.daily.length > 1">{{
          dayAndMonth(slots.at(-1).date)
        }}</time>
      </div>
      <details v-disclosure>
        <summary>{{ t('account_daily') }}</summary>
        <div>
          <div v-for="day in data.daily" :key="day.date" class="key-row">
            <time :datetime="day.date">{{ dayAndMonth(day.date) }}</time>
            <b>{{ dayAmount(day.bytes) }}</b>
          </div>
        </div>
      </details>
    </template>
    <p v-else>{{ t('common_empty') }}</p>
  </section>
  <AddOnCard kind="change_traffic_package" />
</template>
<style scoped>
.cabinet-main .traffic-period {
  display: flex;
  align-items: center;
  gap: clamp(16px, 2vw, 32px);
  flex-wrap: wrap;
  min-height: clamp(210px, 16vw, 311px);
  background: #0a132a url('/art/v2/traffic-card.webp') center / 100% 100%;
}
.period-details {
  flex: 1 1 200px;
}
.usage-ring {
  position: relative;
  isolation: isolate;
  flex: none;
  width: clamp(130px, 12vw, 210px);
  aspect-ratio: 1;
  border-radius: 50%;
  display: grid;
  align-content: center;
  justify-items: center;
  background: transparent;
}
.usage-ring svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}
.usage-ring strong {
  font-size: clamp(1.25rem, 2vw, 2rem);
}
.chart-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.daily-traffic .usage-chart {
  height: clamp(120px, 11vw, 210px);
}
@media (max-width: 550px) {
  .traffic-period {
    justify-content: center;
  }
  .period-details {
    width: 100%;
  }
}
.period-details .period-values {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin-block: 18px;
}
.period-values .key-row {
  display: grid;
  border: 0;
  gap: 2px;
  padding: 0;
}
.period-values span {
  font-size: 0.8rem;
  color: var(--muted);
}
.period-values b {
  font-size: clamp(1rem, 1.7vw, 1.45rem);
}
.period-details progress {
  width: 100%;
  height: 8px;
  appearance: none;
  border: none;
  border-radius: 12px;
  background: #242c45;
  overflow: hidden;
}
.period-details progress::-webkit-progress-bar {
  background: #242c45;
}
.period-details progress::-webkit-progress-value {
  background: linear-gradient(90deg, #4482ff, #20d0c7);
}
.period-details progress::-moz-progress-bar {
  background: linear-gradient(90deg, #4482ff, #20d0c7);
}
.period-details > small {
  display: block;
  text-align: right;
  color: var(--muted);
}
.daily-traffic .usage-chart {
  position: relative;
  gap: clamp(1px, calc(0.4 * var(--layout-vw)), 8px);
  margin: 0;
  min-width: 0;
  background: repeating-linear-gradient(
    to top,
    transparent 0 calc(33.333% - 1px),
    #ffffff12 calc(33.333% - 1px) 33.333%
  );
}
.usage-chart label {
  flex: 1 1 0;
  max-width: none;
  min-width: 0;
  display: block;
  position: relative;
  cursor: pointer;
}
.usage-chart i {
  display: block;
  height: 100%;
  border-radius: 5px 5px 1px 1px;
  background: linear-gradient(#7094ed, #204096);
}
.chart-selection {
  --selection-mark-size: 13px;
  position: absolute;
  z-index: 1;
  top: 3px;
  left: 50%;
  transform: translateX(-50%);
}
.usage-chart label:has(:checked) i {
  box-shadow: var(--selected-shadow);
}
.usage-chart label:is(:hover, :focus-within, :has(:checked)) i {
  background: linear-gradient(#58dad4, #356efa);
}
.chart-tip {
  display: none;
  position: absolute;
  z-index: 1;
  bottom: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%);
  background: white;
  color: #0a1330;
  text-align: center;
  font-size: 0.72rem;
  white-space: nowrap;
  padding: 5px 9px;
  border-radius: 8px;
  pointer-events: none;
}
.chart-tip b {
  display: block;
}
.usage-chart label:is(:hover, :focus-within, :has(:checked)) .chart-tip {
  display: block;
}
.usage-chart label:first-child .chart-tip {
  left: 0;
  transform: none;
}
.usage-chart label:last-child:not(:first-child) .chart-tip {
  left: auto;
  right: 0;
  transform: none;
}
.chart-dates {
  display: flex;
  justify-content: space-between;
  color: var(--muted);
  font-size: 0.76rem;
  margin-bottom: 16px;
}

.chart-plot {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 10px;
  align-items: stretch;
  margin-top: 42px;
}
.chart-axis {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  color: var(--muted);
  font-size: 0.75rem;
  text-align: end;
}
.chart-axis span {
  line-height: 1;
}
.chart-dates {
  margin-inline-start: 54px;
}
.period-caption {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  color: var(--muted);
}
.period-caption small:last-child {
  margin-inline-start: auto;
}
.chart-average {
  color: var(--muted);
  margin-inline-start: auto;
}
@media (max-width: 550px) {
  .chart-average {
    margin: 0;
  }
}
.daily-traffic .usage-chart > .unreported {
  height: 4px;
  background: #242b3f;
}
@media (min-width: 1101px) {
  .daily-traffic .usage-chart {
    height: 180px;
  }
  .daily-traffic .chart-plot {
    margin-top: 32px;
  }
}
.daily-traffic.account-panel {
  padding: clamp(18px, 2vw, 28px);
}
.daily-traffic .chart-heading h2 {
  margin: 0;
}
.period-values .key-row {
  margin: 0;
}
.usage-chart label:has(:focus-visible) {
  outline: 2px solid #b2d0ff;
  outline-offset: 2px;
}
@media (max-width: 550px) {
  .chart-heading {
    gap: 8px;
  }
  .period-details .period-values {
    gap: 12px;
    justify-content: space-between;
  }
  .chart-axis {
    font-size: 0.67rem;
  }
  .usage-chart .chart-tip {
    font-size: 0.69rem;
  }
  .chart-average {
    width: 100%;
  }
}
</style>
