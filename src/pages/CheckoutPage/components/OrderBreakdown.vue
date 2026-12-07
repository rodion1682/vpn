<script setup>
import { computed } from 'vue'
import { useDisplay } from '@/composables/useDisplay'

const props = defineProps({
  lines: Array,
  total: { type: Object, required: true },
  baseTotal: Object,
  addOns: Boolean,
  itemCount: Number,
})

const { t, money } = useDisplay()

const difference = computed(() =>
  props.baseTotal?.currency === props.total.currency
    ? props.total.amount - props.baseTotal.amount
    : null,
)
</script>
<template>
  <template v-if="addOns && baseTotal && difference != null">
    <div class="summary-row">
      <span
        >{{ t('order_review_add_ons')
        }}<small v-if="itemCount">{{
          t('account_cart_positions', itemCount)
        }}</small></span
      >
      <strong>{{ money(baseTotal) }}</strong>
    </div>
    <div
      v-if="difference"
      class="summary-row"
      :class="{ discount: difference < 0 }"
    >
      <span>{{
        difference < 0
          ? t('quote_line_discount')
          : t('order_review_price_change')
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
        ($te('quote_line_' + line.kind)
          ? t('quote_line_' + line.kind)
          : t('quote_line_other'))
      }}</span>
      <strong>{{ money(line.amount) }}</strong>
    </div>
  </template>
</template>
<style scoped>
.summary-row {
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
.summary-row.discount strong {
  color: #51ddcb;
}

.summary-row small {
  display: block;
  font-size: 0.75rem;
  color: var(--muted);
}
</style>
