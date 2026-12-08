<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAccountStore } from '@/stores/accountOverview'
import BaseButton from '@/components/base/BaseButton.vue'
import AddOnCard from './AddOnCard.vue'

const { t } = useI18n()
const account = useAccountStore()

const subscription = computed(() => account.subscription)
const canUpgrade = computed(
  () =>
    subscription.value?.tier === 'simple' &&
    ['active', 'limited'].includes(subscription.value.status),
)
</script>

<template>
  <AddOnCard v-if="canUpgrade" kind="upgrade_tier" />
  <section v-else v-enter-view class="glass account-panel">
    <p>
      {{
        t(
          subscription?.tier === 'premium'
            ? 'account_upgrade_already_premium'
            : 'account_upgrade_renew_first',
        )
      }}
    </p>
  </section>
  <BaseButton
    variant="link"
    class="mt-4 inline-block"
    to="/account/subscription"
  >
    {{ t('common_back') }}
  </BaseButton>
</template>
