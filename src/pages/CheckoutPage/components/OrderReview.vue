<script setup>
import { computed, ref } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'

const props = defineProps({
  total: { type: Object, required: true },
  balance: Object,
  busy: Boolean,
})

defineEmits(['purchase'])

const { t, money } = useDisplay()
const pay = ref(null)

defineExpose({ focus: () => pay.value?.$el?.focus() })

const after = computed(() =>
  props.balance?.currency === props.total.currency &&
  props.balance.amount >= props.total.amount
    ? { ...props.balance, amount: props.balance.amount - props.total.amount }
    : null,
)
</script>
<template>
  <div class="order-total">
    <span>{{ t('common_total') }}</span>
    <strong>{{ money(total) }}</strong>
  </div>
  <BaseButton
    ref="pay"
    variant="primary"
    wide
    :disabled="busy"
    @click="$emit('purchase')"
    >{{ t(busy ? 'common_busy_order' : 'common_confirm')
    }}<template v-if="!busy"> · {{ money(total) }}</template></BaseButton
  >
  <small v-if="balance" class="balance-after">{{
    after
      ? t('funds_balance_after', {
          balance: money(balance),
          remainder: money(after),
        })
      : t('funds_balance_now', { balance: money(balance) })
  }}</small>
</template>
<style scoped>
.order-total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
.order-total {
  padding-top: 16px;
  border-top: 1px solid var(--line);
  margin: 8px 0 0;
}
.order-total span {
  color: var(--muted);
  font-size: 0.9rem;
}
.order-total strong {
  font-size: clamp(1.7rem, 2.1vw, 2rem);
  line-height: 1.15;
}
.primary {
  min-height: 54px;
  justify-content: center;
}
.balance-after {
  display: block;
  color: var(--muted);
  text-align: center;
  font-size: 0.81rem;
}
</style>
