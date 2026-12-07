<script setup>
import { computed } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { ChartIcon, LaptopIcon, CartIcon, InfoIcon } from '@/components/icons'
import { trafficLabel } from '@/utils/subscriptionCatalog'
import { useAccountResource } from '@/composables/useAccountResource'
import { useDisplay } from '@/composables/useDisplay'
import CheckoutRow from './CheckoutRow.vue'
import SubscriptionCartRows from './SubscriptionCartRows.vue'
import { isSubscriptionItem } from '../utils/quoteItems'

const props = defineProps({
  cart: Object,
  cartName: { type: String, required: true },
  state: String,
  addOns: Boolean,
  canRemove: Boolean,
  selection: Object,
  busy: Boolean,
})
const emit = defineEmits(['remove', 'remove-selection', 'change-subscription'])

const { t, money, country } = useDisplay()
const { data: subscription } = useAccountResource(() =>
  props.addOns ? '/subscription' : null,
)

const draftItem = computed(
  () =>
    props.selection && {
      ...props.selection.config,
      type: 'new_subscription',
    },
)
const items = computed(() =>
  draftItem.value ? [draftItem.value] : (props.cart?.items ?? []),
)
const subscriptionLines = computed(() =>
  props.selection ? props.selection.lines : props.cart?.price?.lines,
)

function remove(item) {
  if (item === draftItem.value) emit('remove-selection')
  else emit('remove', item)
}

function removeLabel(item) {
  if (!props.canRemove) return
  if (item === draftItem.value) return t('checkoutScreen.removeSelection')
  if (isSubscriptionItem(item)) return t('cab.remove')
  return t('checkoutScreen.removeOption', { option: itemTitle(item) })
}

function changeSubscription(item, config) {
  const savedItem = item === draftItem.value ? null : item
  emit('change-subscription', savedItem, config)
}

function itemIcon(item) {
  if (item.type === 'add_devices') return LaptopIcon
  if (['add_traffic', 'change_traffic_package'].includes(item.type))
    return ChartIcon
  return CartIcon
}

function trafficSize(megabytes, gigabytes) {
  return megabytes != null ? megabytes / 1024 : gigabytes
}

function itemTitle(item) {
  if (item.type === 'add_locations' && item.locations?.length) {
    const key =
      item.locations.length === 1 ? 'cartLines.country' : 'cartLines.countries'
    return t(key, { names: item.locations.map(country).join(', ') })
  }
  if (item.type === 'add_devices' && item.device_limit)
    return t('cartLines.deviceLimit', { value: item.device_limit })
  const size = trafficSize(item.traffic_mb, item.traffic_gb)
  if (item.type === 'change_traffic_package' && size)
    return t('cartLines.traffic', { value: trafficLabel(size) })
  return t('actions.' + item.type)
}

function itemDetail(item) {
  if (item.type === 'add_devices' && subscription.value?.device_limit)
    return t('cartLines.previousLimit', {
      value: subscription.value.device_limit,
    })

  const sub = subscription.value
  if (item.type === 'change_traffic_package' && sub) {
    const previous = trafficSize(sub.traffic_package_mb, sub.traffic_package_gb)
    if (previous)
      return t('cartLines.previous', { value: trafficLabel(previous) })
  }

  const cities = item.locations
    ?.map(location => location.city)
    .filter(Boolean)
    .join(', ')
  const details = [cities, item.tier]
  if (item.type !== 'add_devices' && item.device_limit)
    details.push(t('ticketDevices', item.device_limit))
  const size = trafficSize(item.traffic_mb, item.traffic_gb)
  if (item.type !== 'change_traffic_package' && size)
    details.push(trafficLabel(size))
  return details.filter(Boolean).join(' · ')
}

function validUntil(item) {
  const sub = subscription.value

  if (!sub || !props.addOns) return ''

  const date =
    item.type === 'add_traffic' ? sub.traffic?.resets_at : sub.expires_at

  if (!date) return ''

  const end = new Date(date).toLocaleDateString('ru', {
    day: 'numeric',
    month: 'long',
  })

  return item.type !== 'add_traffic' && sub.days_left != null
    ? t('cartLines.forPeriod', { days: t('cab.days', sub.days_left), end })
    : t('cartLines.until', { end })
}
</script>
<template>
  <section v-enter-view class="glass checkout-items">
    <header class="cart-heading">
      <img src="/art/v2/cart-icon.webp" width="48" height="48" alt="" />
      <h2>{{ cartName }}</h2>
      <small v-if="items.length">{{
        t('cab.cartPositions', items.length)
      }}</small>
    </header>
    <p v-if="state === 'loading'">{{ t('loading') }}</p>
    <template v-else-if="state === 'ready'">
      <template v-for="item in items" :key="item.id ?? item.type">
        <SubscriptionCartRows
          v-if="isSubscriptionItem(item)"
          :item="item"
          :lines="subscriptionLines"
          :remove-label="removeLabel(item)"
          :busy="busy"
          @remove="remove(item)"
          @change="changeSubscription(item, $event)"
        />
        <CheckoutRow
          v-else
          :title="itemTitle(item)"
          :detail="itemDetail(item)"
          :validity="validUntil(item)"
          :country-code="
            item.type === 'add_locations'
              ? item.locations?.[0]?.country_code
              : undefined
          "
          :icon="itemIcon(item)"
          :amount="item.amount ? money(item.amount) : undefined"
          :remove-label="removeLabel(item)"
          :busy="busy"
          @remove="remove(item)"
        />
      </template>
      <p v-if="!items.length">
        {{ t('cart_empty') }}
      </p>
    </template>
    <p v-if="addOns" class="cart-terms">
      <SvgIcon :icon="InfoIcon" />{{ t('cartLines.terms') }}
    </p>
    <BaseButton v-else to="/account/buy">{{ t('navBuilder') }}</BaseButton>
  </section>
</template>
<style scoped>
.checkout-items {
  border-radius: 24px;
  padding: clamp(20px, 1.55vw, 28px);
  background: #080e23 url('/art/v2/cart-items.webp') center/100% 100%;
}
.cart-heading {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 12px;
}
.cart-heading h2 {
  font-size: 1.25rem;
}
.cart-heading small {
  margin-left: auto;
  color: var(--muted);
}
.checkout-items > .button,
.cart-terms {
  margin-top: 16px;
}
.cart-terms {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-radius: 16px;
  background: #121e3a;
  color: #c1cee4;
  font-size: 0.88rem;
}
</style>
