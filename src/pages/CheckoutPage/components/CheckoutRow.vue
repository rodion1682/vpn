<script setup>
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CloseIcon } from '@/components/icons'

defineProps({
  title: String,
  detail: String,
  note: String,
  validity: String,
  amount: String,
  countryCode: String,
  icon: [Object, String],
  removeLabel: String,
  busy: Boolean,
})

defineEmits(['remove'])
</script>

<template>
  <article class="cart-row">
    <BaseCountryFlag v-if="countryCode" :code="countryCode" />
    <span v-else class="cart-icon"><SvgIcon :icon="icon" /></span>
    <div class="row-copy">
      <b>{{ title }}</b>
      <small v-if="detail">{{ detail }}</small>
      <small v-if="note">{{ note }}</small>
      <small v-if="validity" class="mobile-validity">{{ validity }}</small>
    </div>
    <small v-if="validity" class="item-validity">{{ validity }}</small>
    <strong v-if="amount" class="row-amount">{{ amount }}</strong>
    <BaseButton
      v-if="removeLabel"
      variant="plain"
      class="remove-cart"
      :aria-label="removeLabel"
      :title="removeLabel"
      :disabled="busy"
      @click="$emit('remove')"
    >
      <SvgIcon :icon="CloseIcon" />
    </BaseButton>
  </article>
</template>

<style scoped>
.cart-row {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto minmax(62px, auto) 40px;
  align-items: center;
  gap: 16px;
  min-height: 77px;
  padding: 14px 0;
  border-top: 1px solid var(--line);
  --flag-size: 40px;
}
.cart-icon {
  display: grid;
  place-items: center;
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
.row-copy {
  grid-column: 2;
  overflow-wrap: anywhere;
}
.row-copy b {
  font-weight: 620;
}
.row-copy small {
  display: block;
}
.cart-row small {
  color: var(--muted);
}
.row-amount {
  grid-column: 4;
  text-align: end;
  white-space: nowrap;
}
.remove-cart {
  grid-column: 5;
  justify-content: center;
  min-width: 0;
  min-height: 40px;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #ffffff0e;
  color: #b9c9e6;
}
.remove-cart:not(:disabled):hover {
  color: var(--ink);
  background: #ffffff1a;
}
.row-copy .mobile-validity {
  display: none;
}
.item-validity {
  grid-column: 3;
  font-size: 0.8rem;
}
@media (max-width: 1100px) {
  .item-validity {
    display: none;
  }
  .row-copy .mobile-validity {
    display: block;
    font-size: 0.75rem;
  }
}
@media (max-width: 550px) {
  .cart-row {
    grid-template-columns: 30px minmax(0, 1fr) 0 auto 32px;
    gap: 7px;
    min-height: 64px;
    --flag-size: 30px;
  }
  .cart-icon {
    height: 30px;
  }
  .row-amount {
    font-size: 0.875rem;
  }
}
</style>
