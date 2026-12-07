<script setup>
import { trafficLabel } from '@/utils/subscriptionCatalog'
import { computed } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/accountOverview'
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
      (' ' + t('common_gb')),
)
</script>
<template>
  <nav
    v-enter-view
    v-if="sub"
    class="overview-tiles"
    :aria-label="t('account_subscription')"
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
        <span>{{ t('account_' + key) }}</span>
        <small aria-hidden="true">›</small>
      </div>
      <template v-if="key === 'countries'">
        <b>{{ t('site_country_count', sub.locations?.length ?? 0) }}</b>
        <div class="tile-flags">
          <BaseCountryFlag
            v-for="row in sub.locations?.slice(0, 7)"
            :key="row.id"
            :code="row.country_code"
          />
        </div>
        <small class="metric-note compact-detail">{{
          t('overview_counts_country_summary', {
            included,
            extra: (sub.locations?.length ?? 0) - included,
          })
        }}</small>
        <small class="metric-note full-detail"
          >{{ t('overview_counts_base') }} {{ included }}<br />{{
            t('overview_counts_purchased')
          }}
          {{ (sub.locations?.length ?? 0) - included }}</small
        >
      </template>
      <template v-else-if="key === 'devices'">
        <b>{{
          t('common_count_of', {
            current: sub.devices_count,
            total: sub.device_limit,
          })
        }}</b>
        <div
          v-if="sub.device_limit > 0 && sub.device_limit <= 10"
          class="device-segments"
          :aria-label="t('common_devices')"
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
          :aria-label="t('common_devices')"
        />
        <small
          v-if="sub.devices_count != null && sub.device_limit != null"
          class="metric-note"
        >
          <span class="full-detail"
            >{{
              t('overview_counts_device_occupancy', {
                used: sub.devices_count,
                total: sub.device_limit,
              })
            }}<br
          /></span>
          {{
            t('overview_counts_slots_available', {
              count: Math.max(0, sub.device_limit - sub.devices_count),
            })
          }}
        </small>
      </template>
      <template v-else-if="key === 'traffic'">
        <b v-if="used !== null" class="compact-detail"
          >{{ used }} / {{ trafficLabel(sub.traffic_package_gb) }}</b
        >
        <b :class="{ 'full-detail': used !== null }">{{
          used === null
            ? trafficLabel(sub.traffic_package_gb)
            : used +
              (' ' + t('overview_counts_of') + ' ') +
              trafficLabel(sub.traffic_package_gb)
        }}</b>
        <progress
          v-if="sub.traffic?.limit_bytes > 0"
          :value="sub.traffic.used_bytes"
          :max="sub.traffic.limit_bytes"
          :aria-label="t('common_traffic')"
        />
        <small v-if="availableTraffic" class="metric-note"
          >{{ t('account_available') }} {{ availableTraffic
          }}<span v-if="sub.traffic?.resets_at" class="full-detail"
            ><br />{{
              t('overview_counts_traffic_reset', {
                date: new Date(sub.traffic.resets_at).toLocaleDateString(
                  locale,
                  { day: 'numeric', month: 'long' },
                ),
              })
            }}</span
          ></small
        >
      </template>
      <template v-else>
        <b class="full-detail">{{
          sub.status === 'active'
            ? t('account_link_active')
            : t('common_' + sub.status)
        }}</b>
        <b class="compact-detail">{{ t('common_' + sub.status) }}</b>
        <div v-if="sub.status === 'active'" class="client-tags">
          <span>Happ</span>
          <span>Hiddify</span>
        </div>
        <small class="metric-note">{{
          t('overview_counts_qr_and_link')
        }}</small>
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
  min-width: 0;
  min-height: 224px;
  padding: clamp(14px, 1.15vw, 22px);
  border-radius: 24px;
  background: linear-gradient(145deg, #0b1120ed, #04091cef);
}
.overview-tiles a > div:first-child {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9375rem;
  font-weight: 600;
  color: #c1cde3;
}
.overview-tiles a > div:first-child > img {
  flex: none;
  width: 52px;
  margin: -8px 0 -8px -8px;
}
.overview-tiles div small {
  margin-left: auto;
}
.overview-tiles b {
  display: block;
  font-size: clamp(1.15rem, 1.4vw, 1.675rem);
  margin: 10px 0 14px;
  line-height: 1.2;
}
.tile-flags {
  display: flex;
  flex-wrap: wrap;
}
.tile-flags :deep(.country-flag) {
  --flag-size: 30px;
  border: 2px solid #131929;
}
.tile-flags :deep(.country-flag + .country-flag) {
  margin-left: -1px;
}
.overview-tiles .metric-note {
  display: block;
  margin-top: 12px;
  color: #a6b5d1;
  font-size: 0.8125rem;
  line-height: 1.45;
}
.device-segments,
.client-tags {
  display: flex;
  flex-wrap: wrap;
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
  width: 100%;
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
  font-size: 0.75rem;
  background: #ffffff0d;
  padding: 4px 8px;
  border-radius: 8px;
}
.overview-tiles .compact-detail {
  display: none;
}
@media (max-width: 1050px) {
  .overview-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 820px) {
  .overview-tiles {
    margin: 16px 0;
    gap: 16px;
  }
  .overview-tiles a {
    min-height: 150px;
    padding: 16px clamp(10px, 4.6vw, 18px);
    border-radius: 20px;
  }
  .overview-tiles a > div:first-child {
    gap: 6px;
    font-size: clamp(0.7rem, 3.34vw, 0.8125rem);
    line-height: 1.2;
  }
  .overview-tiles a > div:first-child > img {
    width: clamp(28px, 10.25vw, 40px);
    margin: -4px 0 -4px -6px;
  }
  .overview-tiles div small,
  .overview-tiles .full-detail {
    display: none;
  }
  .overview-tiles .compact-detail {
    display: block;
  }
  .overview-tiles b {
    margin: 6px 0 10px;
    font-size: 1.22rem;
  }
  .overview-tiles .metric-note {
    font-size: 0.75rem;
    margin-top: 8px;
  }
  .tile-flags :deep(.country-flag) {
    --flag-size: clamp(15px, 5.1vw, 20px);
    border-width: 1px;
  }
  .tile-flags :deep(.country-flag + .country-flag) {
    margin-left: -2px;
  }
}
</style>
