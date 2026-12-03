<script setup>
import { trafficLabel } from '@/features/subscription/catalog'
import { computed } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/account/overview'
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'

const { t, locale } = useDisplay()
const account = useAccountStore()
const sub = computed(() => account.subscription)

const used = computed(() =>
  sub.value?.traffic?.used_bytes == null
    ? null
    : new Intl.NumberFormat(locale.value, { maximumFractionDigits: 2 }).format(
        sub.value.traffic.used_bytes / 1024 ** 3,
      ),
)
const included = computed(
  () => sub.value?.locations?.filter(row => row.is_included).length ?? 0,
)
const availableTraffic = computed(() =>
  sub.value?.traffic?.remaining_bytes == null
    ? ''
    : new Intl.NumberFormat(locale.value, { maximumFractionDigits: 2 }).format(
        sub.value.traffic.remaining_bytes / 1024 ** 3,
      ) +
      (' ' + t('gb')),
)
</script>
<template>
  <nav
    v-enter-view
    v-if="sub"
    class="overview-tiles"
    :aria-label="t('cab.subscription')"
  >
    <RouterLink
      v-for="key in ['countries', 'devices', 'traffic', 'connect']"
      :key="key"
      class="glass"
      :to="'/account/' + key"
    >
      <div>
        <img
          :src="'/art/v2/' + key + '-icon.webp'"
          alt=""
          width="56"
          height="56"
        />
        <span>{{ t('cab.' + key) }}</span>
        <small aria-hidden="true">›</small>
      </div>
      <template v-if="key === 'countries'">
        <b>{{ t('v2.countryCount', sub.locations?.length ?? 0) }}</b>
        <div class="tile-flags">
          <BaseCountryFlag
            v-for="row in sub.locations?.slice(0, 7)"
            :key="row.id"
            :code="row.country_code"
          />
        </div>
        <small class="metric-note"
          >{{ t('overviewCounts.base') }} {{ included }}<br />{{
            t('overviewCounts.purchased')
          }}
          {{ (sub.locations?.length ?? 0) - included }}</small
        >
      </template>
      <template v-else-if="key === 'devices'">
        <b>{{
          t('countOf', { current: sub.devices_count, total: sub.device_limit })
        }}</b>
        <div
          v-if="sub.device_limit > 0 && sub.device_limit <= 10"
          class="device-segments"
          :aria-label="t('devices')"
        >
          <i
            v-for="n in sub.device_limit"
            :key="n"
            :class="{ filled: n <= sub.devices_count }"
          ></i>
        </div>
        <progress
          v-else
          :value="sub.devices_count"
          :max="sub.device_limit"
          :aria-label="t('devices')"
        />
        <small
          v-if="sub.devices_count != null && sub.device_limit != null"
          class="metric-note"
          >{{ t('overviewCounts.freeSlots') }}
          {{ Math.max(0, sub.device_limit - sub.devices_count) }}</small
        >
      </template>
      <template v-else-if="key === 'traffic'">
        <b>{{
          used === null
            ? trafficLabel(sub.traffic_package_gb)
            : used +
              (' ' + t('overviewCounts.of') + ' ') +
              trafficLabel(sub.traffic_package_gb)
        }}</b>
        <progress
          v-if="sub.traffic?.limit_bytes > 0"
          :value="sub.traffic.used_bytes"
          :max="sub.traffic.limit_bytes"
          :aria-label="t('traffic')"
        />
        <small v-if="availableTraffic" class="metric-note"
          >{{ t('cab.available') }} {{ availableTraffic }}</small
        >
      </template>
      <template v-else>
        <b>{{
          sub.status === 'active' ? t('cab.linkActive') : t(sub.status)
        }}</b>
        <div v-if="sub.status === 'active'" class="client-tags">
          <span>Happ</span>
          <span>Hiddify</span>
        </div>
        <small class="metric-note">{{ t('overviewCounts.qrAndLink') }}</small>
      </template>
    </RouterLink>
  </nav>
</template>
<style scoped>
.overview-tiles {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(12px, 1.3vw, 24px);
  margin: 24px 0;
}
.overview-tiles a {
  padding: clamp(12px, 1.2vw, 20px);
  min-height: clamp(135px, 11vw, 214px);
  background: linear-gradient(140deg, #132647dd, #080d21);
}
.overview-tiles a > div:first-child {
  display: flex;
  align-items: center;
  gap: 5px;
  font-weight: 600;
}
.overview-tiles img {
  width: clamp(28px, 3vw, 52px);
}
.overview-tiles div small {
  margin-left: auto;
}
.overview-tiles b {
  display: block;
  font-size: clamp(1.15rem, 1.4vw, 1.6rem);
  margin: 10px 0;
}
.tile-flags {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
}
.tile-flags :deep(img) {
  width: 23px;
  border-radius: 50%;
  height: 23px;
  object-fit: cover;
}
.overview-tiles progress {
  width: 100%;
  height: 6px;
  accent-color: #2ed2c3;
}
@media (max-width: 1050px) {
  .overview-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 440px) {
  .overview-tiles {
    gap: 8px;
  }
  .overview-tiles a {
    min-width: 0;
    padding: 12px 10px;
  }
  .overview-tiles a > div:first-child {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    font-size: 0.85rem;
  }
  .overview-tiles a > div:first-child img {
    grid-column: 1 / -1;
  }
  .overview-tiles span {
    overflow-wrap: anywhere;
  }
}
.overview-tiles a {
  background: linear-gradient(145deg, #0b1120ed, #04091cef);
  border-radius: 24px;
  min-height: 224px;
}
.overview-tiles .metric-note {
  display: block;
  color: #a6b5d1;
  font-size: 0.81rem;
  margin-top: 12px;
}
.device-segments,
.client-tags {
  display: flex;
  gap: 6px;
  align-items: center;
}
.device-segments i {
  flex: 1;
  background: #252b3e;
  height: 8px;
  border-radius: 8px;
}
.device-segments .filled {
  background: linear-gradient(90deg, #4778ff, #1ecbbd);
}
.overview-tiles progress {
  display: block;
  appearance: none;
  border: 0;
  height: 8px;
  overflow: hidden;
  border-radius: 8px;
  background: #23283b;
}
.overview-tiles progress::-webkit-progress-bar {
  background: #23283b;
}
.overview-tiles progress::-webkit-progress-value {
  background: linear-gradient(90deg, #467fff, #1bcfc2);
}
.overview-tiles progress::-moz-progress-bar {
  background: linear-gradient(90deg, #467fff, #1bcfc2);
}
.client-tags span {
  font-size: 0.76rem;
  background: #ffffff0d;
  padding: 4px 8px;
  border-radius: 8px;
}
@media (max-width: 820px) {
  .overview-tiles a {
    min-height: 150px;
    padding: 14px 12px;
  }
  .overview-tiles a > div:first-child {
    display: flex;
    gap: 4px;
  }
  .overview-tiles a > div:first-child img {
    width: 32px;
  }
  .overview-tiles a > div:first-child small {
    display: none;
  }
  .overview-tiles .metric-note {
    font-size: 0.72rem;
  }
  .overview-tiles {
    margin: 16px 0;
  }
  .tile-flags {
    gap: 2px;
  }
  .tile-flags :deep(.country-flag) {
    --flag-size: 18px;
  }
}
</style>
