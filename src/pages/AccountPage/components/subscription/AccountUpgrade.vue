<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAccountStore } from '@/stores/accountOverview'
import BaseButton from '@/components/base/BaseButton.vue'
import AddOnCard from './AddOnCard.vue'

const { t } = useI18n()
const account = useAccountStore()

const subscription = computed(() => account.subscription)
const canUpgrade = computed(() =>
  ['active', 'limited'].includes(subscription.value?.status),
)
</script>

<template>
  <template v-if="canUpgrade">
    <div class="account-grid upgrade-grid">
      <AddOnCard kind="upgrade_tier" />
      <AddOnCard
        kind="add_devices"
        :empty-message="t('account_upgrade_devices_max')"
      />
    </div>
    <section v-enter-view class="glass account-panel upgrade-links">
      <div>
        <h2>{{ t('account_countries') }}</h2>
        <BaseButton variant="link" to="/account/countries">{{
          t('add_ons_countries')
        }}</BaseButton>
      </div>
      <div>
        <h2>{{ t('common_traffic') }}</h2>
        <BaseButton variant="link" to="/account/traffic">{{
          t('add_ons_larger_package')
        }}</BaseButton>
      </div>
    </section>
  </template>
  <section v-else v-enter-view class="glass account-panel">
    <p>{{ t('account_upgrade_renew_first') }}</p>
  </section>
  <BaseButton
    variant="link"
    class="mt-4 inline-block"
    to="/account/subscription"
  >
    {{ t('common_back') }}
  </BaseButton>
</template>

<style scoped>
.upgrade-grid {
  align-items: start;
}
.upgrade-grid > .addon-panel {
  margin-top: 0;
}
.upgrade-links {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 40px;
}
.upgrade-links h2 {
  margin: 0 0 6px;
  font-size: 1.05rem;
}
</style>
