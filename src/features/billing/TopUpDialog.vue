<script setup>
import { ref, watch, computed, nextTick, onScopeDispose } from 'vue'
import { useCurrencyStore } from '@/stores/preferences/currency'
import { useSiteSettings } from '@/stores/content/siteSettings'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import { api, sessionToken } from '@/api/client'
import { useDisplay } from '@/composables/useDisplay'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseAmountInput from '@/components/base/BaseAmountInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'

import BaseRadio from '@/components/base/BaseRadio.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import {
  BoltIcon,
  CloseIcon,
  CreditCardIcon,
  InfoIcon,
  LockIcon,
} from '@/components/icons'
const emit = defineEmits(['closed'])
const props = defineProps({
  methods: { type: Array, required: true },
  limits: Object,
})
const { t, money } = useDisplay()
const modal = ref(null),
  amount = ref(''),
  method = ref(''),
  busy = ref(false),
  message = ref(''),
  invalid = ref([])
const currencies = useCurrencyStore()
const site = useSiteSettings()
const suggested = ref(null)
const shortfall = ref(null)
const amountField = ref(null)
const currency = computed(() => props.limits?.min_amount?.currency)
function suggestedAmount() {
  const needed = suggested.value
  return needed?.currency &&
    needed.currency === currency.value &&
    needed.amount >= props.limits.min_amount.amount &&
    needed.amount <= props.limits.max_amount.amount
    ? String(needed.amount / 100)
    : ''
}

const minor = computed(() =>
  /^\d+(?:[.,]\d{1,2})?$/.test(String(amount.value))
    ? Math.round(Number(String(amount.value).replace(',', '.')) * 100)
    : NaN,
)
let live = true
onScopeDispose(() => {
  live = false
})
watch(
  () => [
    currency.value,
    props.limits?.min_amount?.amount,
    props.limits?.max_amount?.amount,
    props.methods,
  ],
  () => {
    amount.value = suggestedAmount()
    method.value = props.methods[0]?.code || ''
    message.value = ''
    invalid.value = []
  },
  { immediate: true },
)
function showModal(initial = null, isShortfall = false) {
  suggested.value = initial
  shortfall.value = isShortfall ? initial : null
  amount.value = suggestedAmount()
  message.value = ''
  invalid.value = []
  if (!modal.value.open) modal.value.showModal()
  nextTick(() => amountField.value?.querySelector('input')?.focus())
}
defineExpose({ showModal })
const currencyTitle = computed(() =>
  currency.value
    ? new Intl.DisplayNames('ru', { type: 'currency' }).of(currency.value) +
      ' · ' +
      currency.value
    : '',
)
const payable = computed(() =>
  Number.isSafeInteger(minor.value) && minor.value > 0 && currency.value
    ? money({ amount: minor.value, currency: currency.value })
    : '',
)
async function submit() {
  if (
    busy.value ||
    !props.limits ||
    !props.methods.some(row => row.code === method.value)
  )
    return
  if (
    !Number.isSafeInteger(minor.value) ||
    minor.value < props.limits.min_amount.amount ||
    minor.value > props.limits.max_amount.amount
  ) {
    message.value = 'cab.amountRange'
    return
  }
  busy.value = true
  message.value = ''
  invalid.value = []
  const token = sessionToken(),
    body = {
      amount: minor.value,
      currency: currency.value,
      payment_method: method.value,
    }
  try {
    // Keep an ambiguous retry tied to the same currency, amount and payment method.
    const hash = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(JSON.stringify(body)),
    )
    const signature = Array.from(new Uint8Array(hash), v =>
      v.toString(16).padStart(2, '0'),
    ).join('')
    const saved = JSON.parse(sessionStorage.getItem('tunnel.topup') || 'null')
    if (token !== sessionToken() || !live) return
    const intent =
      saved?.signature === signature
        ? saved
        : { signature, key: crypto.randomUUID() }
    sessionStorage.setItem('tunnel.topup', JSON.stringify(intent))
    const result = await api('/balance/top-ups', {
      method: 'POST',
      privateRequest: true,
      body,
      key: intent.key,
    })
    if (token !== sessionToken() || !live) return
    const url = new URL(result.payment_url)
    if (url.protocol !== 'https:') throw Error('Invalid payment URL')
    sessionStorage.removeItem('tunnel.topup')
    window.location.assign(url.href)
  } catch (error) {
    if (!live || token !== sessionToken()) return
    if ([403, 422].includes(error.status))
      sessionStorage.removeItem('tunnel.topup')
    invalid.value = error.fields || []
    message.value =
      error.status === 422 &&
      invalid.value.some(key =>
        [
          'first_name',
          'last_name',
          'address',
          'city',
          'zip_code',
          'country',
          'phone',
        ].includes(key),
      )
        ? 'shortFormUnavailable'
        : ['email_not_verified', 'validation_failed'].includes(error.code)
          ? error.code
          : 'error'
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <dialog
    ref="modal"
    class="glass topup-modal"
    @close="emit('closed')"
    :aria-label="t('cab.addFunds')"
    @cancel="busy && $event.preventDefault()"
  >
    <div class="dialog-heading">
      <h2>{{ t('cab.addFunds') }}</h2>
      <BaseButton
        class="close-topup"
        variant="plain"
        :disabled="busy"
        :aria-label="t('cab.close')"
        @click="modal.close()"
        ><SvgIcon :icon="CloseIcon"
      /></BaseButton>
    </div>
    <p
      v-if="
        shortfall && shortfall.currency === currency && shortfall.amount > 0
      "
      class="shortfall-note"
    >
      <SvgIcon :icon="InfoIcon" /><span
        >Для покупки не хватает <b>{{ money(shortfall) }}</b>.<template
          v-if="suggestedAmount()"
        >
          Сумма уже указана.</template
        >
        После пополнения подтвердите покупку.</span
      >
    </p>
    <BaseAsyncNotice
      v-if="site.status === 'loading' || site.status === 'error'"
      :state="site.status"
      @retry="site.retry"
    />
    <form v-else @submit.prevent="submit">
      <fieldset :disabled="busy">
        <template v-if="limits && methods.length">
          <div class="amount-field" ref="amountField">
            <BaseAmountInput
              v-model="amount"
              :label="t('cab.amount')"
              :aria-invalid="invalid.includes('amount')"
              :aria-describedby="'topup-range'"
              autofocus
              required
            />
            <span class="amount-unit" aria-hidden="true">{{
              currencies.currencies.find(c => c.code === currency)?.symbol ||
              currency
            }}</span>
            <small id="topup-range"
              >От {{ money(limits.min_amount) }} до
              {{ money(limits.max_amount) }}</small
            >
          </div>
          <div v-if="limits.presets?.length" class="topup-presets">
            <BaseButton
              v-for="preset in limits.presets"
              :key="preset.amount"
              :aria-pressed="minor === preset.amount"
              @click="amount = String(preset.amount / 100)"
              >{{ money(preset) }}</BaseButton
            >
          </div>
        </template>
        <div class="currency-field">
          <span id="topup-currency">Валюта</span>
          <BaseSelect
            v-if="currencies.currencies.length > 1"
            label="Валюта"
            :model-value="currencies.selectedCode"
            :options="
              currencies.currencies.map(c => ({ value: c.code, label: c.code }))
            "
            :disabled="busy"
            @update:model-value="currencies.selectCurrency"
          />
          <p v-else class="currency-value">
            {{ currencyTitle || currencies.selectedCode }}
          </p>
        </div>
        <template v-if="limits && methods.length">
          <fieldset class="method-list">
            <legend>Способ оплаты</legend>
            <BaseRadio
              v-for="m in methods"
              :key="m.code"
              v-model="method"
              name="topup-method"
              :value="m.code"
              class="method-option"
              :disabled="busy"
            >
              <span class="radio-marker" aria-hidden="true"></span
              ><span class="method-icon"
                ><SvgIcon :icon="m.code === 'sbp' ? BoltIcon : CreditCardIcon"
              /></span>
              <span
                ><b>{{ m.code === 'card' ? 'Банковская карта' : m.title }}</b
                ><small v-if="m.code === 'sbp'">Через приложение банка</small
                ><small v-else-if="m.code === 'card'"
                  >На странице платёжной системы</small
                ></span
              >
            </BaseRadio>
          </fieldset>
          <p v-if="message" role="status">{{ t(message) }}</p>
          <BaseButton type="submit" variant="primary" wide :disabled="busy"
            >{{ t(busy ? 'loading' : 'cab.toPayment')
            }}<template v-if="payable && !busy">
              · {{ payable }}</template
            ></BaseButton
          >
          <small class="payment-note"
            ><SvgIcon :icon="LockIcon" /> Данные для оплаты вводятся на странице
            платёжной системы</small
          >
        </template>
        <p v-else>Пополнение в этой валюте недоступно.</p>
      </fieldset>
    </form>
  </dialog>
</template>
<style scoped>
dialog.topup-modal {
  position: fixed;
  inset: 0;
  margin: auto;
  padding: 32px;
  width: min(560px, calc(100% - 32px));
  max-height: calc(100dvh - 40px);
  overflow: auto;
  overscroll-behavior: contain;
  color: var(--ink);
  border: 1px solid #3d4968;
  border-radius: 28px;
  background: #09102a url('/art/v2/topup-dialog.webp') center/100% 100%;
}
dialog::backdrop {
  background: rgb(2 5 15 / 73%);
}
.dialog-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
  gap: 12px;
}
.dialog-heading h2 {
  font-size: 1.75rem;
  line-height: 1.15;
  letter-spacing: -0.04em;
}
.close-topup,
.method-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 40px;
  height: 40px;
  color: inherit;
  background: #ffffff12;
  border-radius: 12px;
}
.shortfall-note {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 15px 16px;
  margin-bottom: 18px;
  font-size: 0.9rem;
  line-height: 1.5;
  border: 1px solid #42629d;
  border-radius: 16px;
  background: #1a2c5399;
}
.shortfall-note svg {
  margin-top: 3px;
}
fieldset {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: 16px;
  border: 0;
  padding: 0;
}
.amount-field {
  position: relative;
}
.amount-field small {
  position: absolute;
  inset: 0 0 auto auto;
  color: #aab8d2;
  font-size: 0.82rem;
}
.amount-field :deep(input) {
  height: 72px;
  font-size: 2rem;
  font-weight: 700;
  letter-spacing: -0.04em;
  background: #0f1c38;
  border-radius: 17px;
}
.topup-presets {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(88px, 100%), 1fr));
  gap: 8px;
  margin-top: -5px;
}
.topup-presets button {
  min-height: 44px;
  font-size: 0.875rem;
  justify-content: center;
  padding: 5px;
  border-radius: 12px;
}
.topup-presets button[aria-pressed='true'] {
  border-color: #759bf2;
}
.currency-field,
.method-list {
  display: grid;
  gap: 8px;
  font-size: 0.875rem;
}
.currency-value {
  padding: 14px 16px;
  background: #ffffff0d;
  border: 1px solid var(--line);
  border-radius: 14px;
  text-transform: capitalize;
}
.method-list legend {
  margin-bottom: 8px;
}
.method-option {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 16px;
  min-height: 64px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: #ffffff0b;
  cursor: pointer;
}
.method-option.chosen {
  border-color: #577fc1;
  background: linear-gradient(115deg, #182e56, #0a1f2c);
}
.method-option:focus-within {
  outline: 2px solid #82aaff;
  outline-offset: 2px;
}
.radio-marker {
  width: 22px;
  height: 22px;
  border: 2px solid #7d89a4;
  border-radius: 50%;
  flex: none;
}
.chosen .radio-marker {
  border-color: #8faeff;
  background: radial-gradient(circle, #82a6ff 0 42%, transparent 46%);
}
.method-option small {
  display: block;
  color: #a3b2ce;
  font-size: 0.76rem;
}
.payment-note {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  text-align: center;
  color: #a4b3ce;
  font-size: 0.79rem;
}
.topup-modal .primary {
  min-height: 56px;
  justify-content: center;
}
@media (max-width: 550px) {
  dialog.topup-modal {
    inset: auto 0 0;
    width: 100%;
    max-width: 100%;
    margin: 0;
    padding: 22px 18px max(20px, env(safe-area-inset-bottom));
    border-radius: 24px 24px 0 0;
    max-height: 95dvh;
  }
  .dialog-heading h2 {
    font-size: 1.5rem;
  }
  .topup-presets {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .amount-field small {
    position: static;
    display: block;
    margin-top: 3px;
  }
  .amount-field :deep(input) {
    height: 60px;
  }
}
.amount-unit {
  position: absolute;
  right: 16px;
  bottom: 16px;
  font-size: 1.35rem;
  color: #adbfdf;
  pointer-events: none;
}
.amount-field :deep(input) {
  padding-inline-end: 58px;
}
</style>
