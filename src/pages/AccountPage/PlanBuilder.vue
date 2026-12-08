<script setup>
import { useDisplay } from '@/composables/useDisplay'
import { useBuilder } from '@/stores/subscriptionBuilder'
import CustomTrafficInput from '@/components/subscription/CustomTrafficInput.vue'
import PeriodOptions from './components/builder/PeriodOptions.vue'
import TierOptions from './components/builder/TierOptions.vue'
import LimitOptions from './components/builder/LimitOptions.vue'
import LocationsBlock from './components/builder/locations/LocationsBlock.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { InfoIcon } from '@/components/icons'
import OrderSummary from './components/builder/summary/OrderSummary.vue'

const { t } = useDisplay()
const store = useBuilder()
</script>
<template>
  <section
    tabindex="-1"
    id="builder"
    aria-labelledby="builder-title"
    class="builder-section"
  >
    <div class="shell">
      <header v-enter-view class="cabinet-title">
        <h1 id="builder-title">{{ t('site_buy') }}</h1>
        <p>{{ t('common_builder_intro') }}</p>
      </header>
      <div class="builder-grid">
        <div class="builder-options">
          <PeriodOptions />
          <TierOptions />
          <LocationsBlock />
          <div class="extras-grid">
            <LimitOptions
              id="devices"
              v-model="store.choice.device_limit"
              :title="t('common_devices')"
              :hint="t('common_devices_help')"
              :step="4"
              :options="store.options.device_limits"
              value-key="limit"
              :state="store.sections.options"
              @retry="store.reload"
            />
            <LimitOptions
              id="traffic"
              :model-value="store.choice.traffic_gb"
              @update:model-value="store.selectTrafficPackage"
              :title="t('common_traffic')"
              :hint="t('common_month_traffic')"
              :step="5"
              :options="store.options.traffic_packages"
              value-key="gb"
              :state="store.sections.options"
              @retry="store.reload"
              :unit="t('common_gb')"
            >
              <CustomTrafficInput />
            </LimitOptions>
          </div>
        </div>
        <aside>
          <OrderSummary />
          <div class="glass info-card">
            <SvgIcon :icon="InfoIcon" />
            <p>
              {{ t('builder_help_activation') }}
            </p>
          </div>
        </aside>
      </div>
    </div>
  </section>
</template>

<style scoped>
.info-card {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.info-card p {
  margin: 0;
}
</style>
