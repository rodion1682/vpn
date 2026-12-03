<script setup>
import { computed, ref } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'

const props = defineProps({
  lines: Array,
  total: { type: Object, required: true },
  balance: Object,
  baseTotal: Object,
  addOns: Boolean,
  busy: Boolean,
})

defineEmits(['purchase'])

const { t, money } = useDisplay()
const pay = ref(null)

defineExpose({ focus: () => pay.value?.$el?.focus() })

const difference = computed(() =>
  props.baseTotal?.currency === props.total.currency
    ? props.total.amount - props.baseTotal.amount
    : null,
)
const after = computed(() =>
  props.balance?.currency === props.total.currency &&
  props.balance.amount >= props.total.amount
    ? { ...props.balance, amount: props.balance.amount - props.total.amount }
    : null,
)
</script>
<template>
  <template v-if="addOns && baseTotal && difference != null">
    <div class="summary-row">
      <span>{{ t('orderReview.addOns') }}</span>
      <strong>{{ money(baseTotal) }}</strong>
    </div>
    <div v-if="difference" class="summary-row">
      <span>{{
        difference < 0 ? t('line_discount') : t('orderReview.priceChange')
      }}</span>
      <strong>{{
        money({ amount: difference, currency: total.currency })
      }}</strong>
    </div>
  </template>
  <template v-else>
    <div v-for="(line, index) in lines" :key="index" class="summary-row">
      <span>{{
        line.label ||
        ($te('line_' + line.kind) ? t('line_' + line.kind) : t('line_other'))
      }}</span>
      <strong>{{ money(line.amount) }}</strong>
    </div>
  </template>
  <div class="order-total">
    <span>{{ t('total') }}</span>
    <strong>{{ money(total) }}</strong>
  </div>
  <BaseButton
    ref="pay"
    variant="primary"
    wide
    :disabled="busy"
    @click="$emit('purchase')"
    >{{ t(busy ? 'busyOrder' : 'confirm')
    }}<template v-if="!busy"> · {{ money(total) }}</template></BaseButton
  >
  <small v-if="balance" class="balance-after">{{
    after
      ? t('funds.balanceAfter', {
          balance: money(balance),
          remainder: money(after),
        })
      : t('funds.balanceNow', { balance: money(balance) })
  }}</small>
</template>
<style scoped>
.summary-row,
.order-total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
.summary-row {
  font-size: 0.94rem;
  color: #c1cde3;
}
.summary-row strong {
  color: var(--ink);
  white-space: nowrap;
  font-weight: 600;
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
