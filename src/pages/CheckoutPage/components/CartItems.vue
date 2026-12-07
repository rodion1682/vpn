<script setup>
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import {
  ChartIcon,
  LaptopIcon,
  CartIcon,
  CloseIcon,
  InfoIcon,
} from '@/components/icons'
import { trafficLabel } from '@/utils/subscriptionCatalog'
import { useAccountResource } from '@/composables/useAccountResource'
import { computed } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import SubscriptionItemDetails from './SubscriptionItemDetails.vue'

const props = defineProps({
  cart: Object,
  cartName: { type: String, required: true },
  state: String,
  addOns: Boolean,
  canRemove: Boolean,
  selection: Object,
  busy: Boolean,
})
const emit = defineEmits(['remove', 'remove-selection'])

const { t, money, country } = useDisplay()
const { data: subscription } = useAccountResource(() =>
  props.addOns ? '/subscription' : null,
)
const draftItem = computed(
  () =>
    props.selection && {
      ...props.selection.config,
      type: 'new_subscription',
      amount: props.selection.total,
    },
)
const items = computed(() =>
  draftItem.value ? [draftItem.value] : (props.cart?.items ?? []),
)

function isSubscription(item) {
  return item.type === 'new_subscription' || item.type === 'renewal'
}

function remove(item) {
  if (item === draftItem.value) emit('remove-selection')
  else emit('remove', item)
}

function trafficSize(megabytes, gigabytes) {
  return megabytes != null ? megabytes / 1024 : gigabytes
}

function itemTitle(item) {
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
      <article
        v-for="item in items"
        :key="item.id ?? item.type"
        class="cart-row"
        :class="{ 'subscription-row': isSubscription(item) }"
      >
        <BaseCountryFlag
          v-if="
            item.type === 'add_locations' && item.locations?.[0]?.country_code
          "
          :code="item.locations[0].country_code"
        />
        <span v-else class="cart-icon"
          ><SvgIcon
            :icon="
              item.type === 'add_devices'
                ? LaptopIcon
                : ['add_traffic', 'change_traffic_package'].includes(item.type)
                  ? ChartIcon
                  : CartIcon
            "
        /></span>
        <div>
          <b v-if="item.type === 'add_locations' && item.locations?.length">{{
            t(
              item.locations.length === 1
                ? 'cartLines.country'
                : 'cartLines.countries',
              { names: item.locations.map(country).join(', ') },
            )
          }}</b>
          <b v-else>{{ itemTitle(item) }}</b>
          <SubscriptionItemDetails v-if="isSubscription(item)" :item="item" />
          <small v-else>{{ itemDetail(item) }}</small>
          <small class="mobile-validity">{{ validUntil(item) }}</small>
        </div>
        <small v-if="validUntil(item)" class="item-validity">{{
          validUntil(item)
        }}</small>
        <b v-if="item.amount">{{ money(item.amount) }}</b>
        <BaseButton
          v-if="canRemove"
          variant="plain"
          class="remove-cart"
          :aria-label="
            item === draftItem
              ? t('checkoutScreen.removeSelection')
              : t('cab.remove')
          "
          :disabled="busy"
          @click="remove(item)"
        >
          <SvgIcon :icon="CloseIcon" />
        </BaseButton>
      </article>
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
  padding: clamp(20px, 2vw, 32px);
}
.remove-cart {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 40px;
  height: 40px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #ffffff0e;
  color: #b9c9e6;
}
.remove-cart:not(:disabled):hover {
  color: var(--ink);
  background: #ffffff1a;
}
.cart-row {
  display: flex;
  gap: 14px;
  align-items: center;
  padding: 16px 0;
  border-top: 1px solid var(--line);
  --flag-size: 40px;
}
.cart-icon {
  display: grid;
  place-items: center;
  flex: 0 0 40px;
  height: 40px;
  border: 1px solid #576d9c;
  border-radius: 12px;
  color: #bcd3ff;
  background: #17284d;
}
.cart-icon svg {
  width: 20px;
  height: 20px;
}
.cart-row > div {
  overflow-wrap: anywhere;
  min-width: 0;
  flex: 1;
}
.cart-row small {
  display: block;
  color: var(--muted);
}
.checkout-items > .button {
  margin-top: 20px;
}
@media (max-width: 550px) {
  .cart-row {
    display: grid;
    grid-template-columns: 32px minmax(0, 1fr) auto;
    gap: 8px;
    --flag-size: 32px;
  }
  .cart-icon {
    height: 32px;
  }
  .cart-row > button {
    grid-column: 2 / -1;
    justify-self: start;
  }
}
.cabinet-main .checkout-items {
  border-radius: 24px;
  padding: clamp(20px, 1.5vw, 28px);
  background: linear-gradient(145deg, #0b1222ee, #050a1fef);
}
.cart-heading {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 12px;
}
.cart-heading small {
  margin-left: auto;
  color: var(--muted);
}
.cart-row {
  min-height: 77px;
}
.cart-row b {
  font-weight: 620;
}
.cart-row > b {
  min-width: 62px;
  text-align: end;
  font-size: 1.0625rem;
  white-space: nowrap;
}
.cart-terms {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 0.88rem;
  color: #c1cee4;
  background: #121e3a;
  padding: 16px;
  border-radius: 16px;
  margin-top: 16px;
}
.cabinet-main .checkout-items {
  background: #080e23 url('/art/v2/cart-items.webp') center/100% 100%;
}
@media (max-width: 550px) {
  .cart-row {
    grid-template-columns: 30px minmax(0, 1fr) auto 32px;
  }
  .cart-row > button {
    grid-column: auto;
    width: 32px;
    height: 40px;
  }
  .cart-row small {
    font-size: 0.77rem;
  }
  .cart-heading {
    flex-wrap: wrap;
  }
}
.cart-row .mobile-validity {
  display: none;
}
.item-validity {
  flex: 0 1 165px;
  font-size: 0.8rem;
}
@media (max-width: 1100px) {
  .cart-row .item-validity {
    display: none;
  }
  .cart-row .mobile-validity:not(:empty) {
    display: block;
    font-size: 0.75rem;
  }
}

.cart-heading h2 {
  font-size: 1.25rem;
}
@media (max-width: 550px) {
  .cart-row > b {
    min-width: 0;
    font-size: 0.9rem;
  }
  .subscription-row > div {
    display: contents;
  }
  .subscription-row .subscription-details {
    grid-column: 1 / -1;
    grid-row: 2;
  }
}
</style>
