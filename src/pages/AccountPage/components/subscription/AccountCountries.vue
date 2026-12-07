<script setup>
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/accountOverview'
import AddOnCard from './AddOnCard.vue'

const { t, country } = useDisplay()
const account = useAccountStore()
</script>

<template>
  <AddOnCard kind="add_locations" class="country-management">
    <section v-enter-view class="glass account-panel">
      <h2>
        <img src="/art/v2/countries-icon.webp" alt="" width="42" height="42" />
        {{ t('cabinet_page_my_countries') }}
        {{ account.subscription.locations?.length ?? 0 }}
      </h2>
      <div class="account-locations">
        <div
          v-for="row in account.subscription.locations"
          :key="row.id"
          class="glass"
        >
          <BaseCountryFlag :code="row.country_code" />
          <div>
            <b class="block truncate" :title="country(row)">{{
              country(row)
            }}</b>
            <small class="truncate" :title="row.city">{{ row.city }}</small>
          </div>
          <small
            class="country-origin"
            :class="{ included: row.is_included }"
            >{{
              row.is_included
                ? t('prices_included')
                : t('cabinet_page_purchased')
            }}</small
          >
        </div>
      </div>
      <p v-if="!account.subscription.locations?.length">
        {{ t('common_no_selection') }}
      </p>
    </section>
  </AddOnCard>
</template>

<style scoped>
.country-origin.included {
  color: #52dccc;
}
.account-locations > div > div {
  min-width: 0;
}
.account-locations > div > small {
  flex-shrink: 0;
}
</style>
