<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import BaseForm from '@/components/base/BaseForm.vue'
import { ref, watch, computed, nextTick, onScopeDispose } from 'vue'
import { useCurrencyStore } from '@/stores/currency'
import { useSiteSettings } from '@/stores/siteSettings'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseFormError from '@/components/base/BaseFormError.vue'
import { createTopUpPayment } from '@/services/topUpPayment'
import { sessionToken } from '@/storage/apiSession'
import { useDisplay } from '@/composables/useDisplay'
import { toMinorUnits } from '@/utils/formatPrice'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseAmountInput from '@/components/base/BaseAmountInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'

import PaymentMethodOptions from './PaymentMethodOptions.vue'
import TopUpPayerFields from './TopUpPayerFields.vue'
import { useTopUpPayer } from './useTopUpPayer'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CloseIcon, InfoIcon, LockIcon } from '@/components/icons'

const emit = defineEmits(['closed'])
const props = defineProps({
  methods: { type: Array, required: true },
  limits: Object,
})

const { t, money, locale } = useDisplay()
const currencies = useCurrencyStore()
const site = useSiteSettings()
const {
  payer,
  openPayer,
  closePayer,
  editPayer,
  rememberBilling,
  payerDetails,
} = useTopUpPayer()

const modal = ref(null)
const amount = ref('')
const method = ref('')
const busy = ref(false)
const message = ref('')
const invalid = ref([])
const requiredPayerFields = ref([])
const suggested = ref(null)
const shortfall = ref(null)
const amountField = ref(null)
const amountChecked = ref(false)
const amountVersion = ref(0)

const currency = computed(() => props.limits?.min_amount?.currency)
const currencySymbol = computed(
  () =>
    currencies.currencies.find(item => item.code === currency.value)?.symbol ||
    currency.value,
)
const currencyTitle = computed(() => {
  if (!currency.value) return ''

  const names = new Intl.DisplayNames(locale.value, { type: 'currency' })
  return names.of(currency.value) + ' · ' + currency.value
})
const hasTopUpOptions = computed(() =>
  Boolean(props.limits && props.methods.length),
)

const suggestedAmount = computed(() => {
  const needed = suggested.value

  if (!needed?.currency || needed.currency !== currency.value) return ''
  const { min_amount, max_amount } = props.limits
  return needed.amount >= min_amount.amount &&
    needed.amount <= max_amount.amount
    ? String(needed.amount / 100)
    : ''
})

const amountInMinorUnits = computed(() => {
  const text = String(amount.value)
  return /^\d+(?:[.,]\d{1,2})?$/.test(text) ? toMinorUnits(text) : NaN
})
const hasParsedAmount = computed(() =>
  Number.isSafeInteger(amountInMinorUnits.value),
)
const payable = computed(() =>
  hasParsedAmount.value && amountInMinorUnits.value > 0 && currency.value
    ? money({ amount: amountInMinorUnits.value, currency: currency.value })
    : '',
)
const amountOutOfRange = computed(
  () =>
    props.limits &&
    hasParsedAmount.value &&
    (amountInMinorUnits.value < props.limits.min_amount.amount ||
      amountInMinorUnits.value > props.limits.max_amount.amount),
)

let live = true

function currencyOptions() {
  return currencies.currencies.map(({ code }) => ({ value: code, label: code }))
}

function paymentOptions() {
  return {
    currency: currency.value,
    minimum: props.limits?.min_amount?.amount,
    maximum: props.limits?.max_amount?.amount,
    methods: props.methods,
  }
}

function resetPaymentFields() {
  resetAmount()
  method.value = props.methods[0]?.code || ''
}

function resetAmount() {
  amount.value = suggestedAmount.value
  message.value = ''
  invalid.value = []
  amountChecked.value = false
}

function showModal(initial = null, isShortfall = false) {
  amountVersion.value++
  suggested.value = initial
  shortfall.value = isShortfall ? initial : null
  resetAmount()
  if (!modal.value.open) {
    requiredPayerFields.value = []
    openPayer()
    modal.value.showModal()
  }
  nextTick(focusAmount)
}

function focusAmount() {
  amountField.value?.focus()
}

function changePayer(field, value) {
  editPayer(field, value)
  clearFieldError(field)
}

function clearFieldError(field) {
  invalid.value = invalid.value.filter(name => name !== field)
  if (!invalid.value.length && message.value === 'common_validation_failed')
    message.value = ''
}

function closeModal() {
  if (modal.value?.open) return
  closePayer()
  emit('closed')
}

function paymentErrorMessage(error) {
  if (error.code === 'payment_gateway_error')
    return 'top_up_gateway_unavailable'
  if (error.code === 'email_not_verified' || error.code === 'validation_failed')
    return 'common_' + error.code
  if (error.status === 422) return 'common_validation_failed'
  return 'top_up_payment_failed'
}

async function submit() {
  const hasPaymentMethod = props.methods.some(row => row.code === method.value)
  if (busy.value || !props.limits || !hasPaymentMethod) return
  if (!hasParsedAmount.value || amountOutOfRange.value) {
    amountChecked.value = true
    await nextTick()
    focusAmount()
    return
  }
  busy.value = true
  message.value = ''
  invalid.value = []

  const token = sessionToken()
  const isCurrent = () => live && token === sessionToken()
  const billing = payerDetails()
  const body = {
    amount: amountInMinorUnits.value,
    currency: currency.value,
    payment_method: method.value,
    ...Object.fromEntries(Object.entries(billing).filter(([, value]) => value)),
  }

  rememberBilling()
  try {
    const url = await createTopUpPayment(body, isCurrent)
    if (url && isCurrent()) window.location.assign(url)
  } catch (error) {
    if (!isCurrent()) return
    invalid.value = error.fields || []
    if (error.status === 422) {
      const missing = invalid.value.filter(
        field => Object.hasOwn(billing, field) && !billing[field],
      )
      requiredPayerFields.value = [
        ...new Set([...requiredPayerFields.value, ...missing]),
      ]
    }
    message.value = paymentErrorMessage(error)
    if (invalid.value.length) nextTick(focusInvalidField)
  } finally {
    busy.value = false
  }
}

function focusInvalidField() {
  modal.value?.querySelector('input[aria-invalid="true"]')?.focus()
}

watch(paymentOptions, resetPaymentFields, { immediate: true })

onScopeDispose(() => {
  live = false
})

defineExpose({ showModal })
</script>
<template>
  <dialog
    v-dismiss-on-backdrop="!busy"
    ref="modal"
    class="glass topup-modal"
    @close="closeModal"
    :aria-label="t('account_add_funds')"
    @cancel="busy && $event.preventDefault()"
  >
    <div class="dialog-heading">
      <h2>{{ t('account_add_funds') }}</h2>
      <BaseButton
        class="close-topup"
        variant="plain"
        :disabled="busy"
        :aria-label="t('account_close')"
        @click="modal.close()"
      >
        <SvgIcon :icon="CloseIcon" />
      </BaseButton>
    </div>
    <p
      v-if="
        shortfall && shortfall.currency === currency && shortfall.amount > 0
      "
      class="shortfall-note"
    >
      <SvgIcon :icon="InfoIcon" /><span
        >{{ t('top_up_shortfall') }} <b>{{ money(shortfall) }}</b>.<template
          v-if="suggestedAmount"
        >
          {{ t('top_up_amount_prefilled') }}</template
        >
        {{ t('top_up_confirm_after_funding') }}</span
      >
    </p>
    <BaseAsyncNotice
      v-if="site.status === 'loading' || site.status === 'error'"
      :state="site.status"
      @retry="site.retry"
    />
    <BaseForm v-else @submit="submit">
      <BaseFormError v-if="message === 'common_validation_failed'" />
      <fieldset :disabled="busy">
        <template v-if="hasTopUpOptions">
          <div class="amount-field">
            <div class="amount-entry">
              <BaseAmountInput
                ref="amountField"
                :key="amountVersion"
                v-model="amount"
                :label="t('account_amount')"
                :aria-invalid="invalid.includes('amount')"
                :validate-success="!amountOutOfRange"
                :error="
                  amountChecked && amountOutOfRange
                    ? t('account_amount_range')
                    : undefined
                "
                @blur="amountChecked = true"
                @update:model-value="clearFieldError('amount')"
                aria-describedby="topup-range"
                autofocus
                required
              >
                <template #control-end>
                  <span
                    class="amount-unit"
                    :class="{ 'has-amount': amount }"
                    aria-hidden="true"
                  >
                    <span v-if="amount" class="amount-width">{{
                      amount
                    }}</span><span>{{ currencySymbol }}</span></span
                  >
                </template>
              </BaseAmountInput>
            </div>
            <small id="topup-range">{{
              t('top_up_range', {
                minimum: money(limits.min_amount),
                maximum: money(limits.max_amount),
              })
            }}</small>
          </div>
          <div v-if="limits.presets?.length" class="topup-presets">
            <BaseButton
              v-for="preset in limits.presets"
              :key="preset.amount"
              :aria-pressed="amountInMinorUnits === preset.amount"
              @click="amount = String(preset.amount / 100)"
              >{{ money(preset) }}</BaseButton
            >
          </div>
        </template>
        <div class="currency-field">
          <span id="topup-currency">{{ t('common_currency') }}</span>
          <BaseSelect
            v-if="currencies.currencies.length > 1"
            :label="t('common_currency')"
            :model-value="currencies.selectedCode"
            :options="currencyOptions()"
            :disabled="busy"
            @update:model-value="currencies.selectCurrency"
          />
          <p v-else class="currency-value">
            {{ currencyTitle || currencies.selectedCode }}
          </p>
        </div>
        <template v-if="hasTopUpOptions">
          <PaymentMethodOptions
            v-model="method"
            :methods="methods"
            :busy="busy"
          />
          <TopUpPayerFields
            :values="payer"
            :invalid="invalid"
            :required-fields="requiredPayerFields"
            @edit="changePayer"
          />
          <BaseNotice
            v-if="message && message !== 'common_validation_failed'"
            tone="error"
            :title="t(message)"
          />
          <BaseButton type="submit" variant="primary" wide :disabled="busy"
            >{{ t(busy ? 'common_loading' : 'account_to_payment')
            }}<template v-if="payable && !busy">
              · {{ payable }}</template
            ></BaseButton
          >
          <small class="payment-note"
            ><SvgIcon :icon="LockIcon" /> {{ t('top_up_secure_entry') }}</small
          >
        </template>
        <p v-else>{{ t('top_up_unsupported_currency') }}</p>
      </fieldset>
    </BaseForm>
  </dialog>
</template>
<style scoped>
dialog.topup-modal {
  position: fixed;
  --dialog-top: clamp(16px, calc(100 * var(--layout-dvh) - 784px), 120px);
  inset: var(--dialog-top) 0 auto;
  margin: 0 auto;
  padding: 32px;
  width: min(560px, calc(100% - 32px));
  max-height: calc(100 * var(--layout-dvh) - var(--dialog-top) - 16px);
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
  font-size: 1.6875rem;
  line-height: 1.15;
  letter-spacing: -0.04em;
}
.close-topup {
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
  padding: 14px 16px;
  margin-bottom: 18px;
  font-size: 0.875rem;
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
  gap: 18px;
  border: 0;
  padding: 0;
}
.amount-field,
.amount-entry {
  position: relative;
}
#topup-range {
  position: absolute;
  inset: 0 0 auto auto;
  color: #aab8d2;
  font-size: 0.82rem;
}
.amount-entry :deep(.base-field),
.currency-field {
  line-height: 1.25;
}
.amount-entry :deep(.base-field) {
  gap: 10px;
}
.amount-field :deep(input) {
  height: 72px;
  background: #0f1c38;
  border-radius: 17px;
}
.amount-field :deep(input[aria-invalid='true']) {
  background: #241424;
}
.topup-presets {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(88px, 100%), 1fr));
  gap: 8px;
  margin-top: -8px;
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
  background: #192f55;
}
.currency-field {
  display: grid;
  gap: 10px;
  font-size: 0.875rem;
}
.currency-value {
  padding: 14px 16px;
  background: #ffffff0d;
  border: 1px solid var(--line);
  border-radius: 14px;
  text-transform: capitalize;
}
.currency-field :deep(.pill),
.currency-value {
  width: 100%;
  min-height: 50px;
}
.currency-field :deep(.pill) {
  justify-content: space-between;
  border-radius: 14px;
}
.payment-note {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  text-align: center;
  color: #a4b3ce;
  font-size: 0.79rem;
  line-height: 1.25;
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
    max-height: calc(95 * var(--layout-dvh));
  }
  .dialog-heading h2 {
    font-size: 1.5rem;
  }
  .topup-presets {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  #topup-range {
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
  inset-inline: 16px;
  bottom: 0;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  height: 72px;
  font-size: 1.35rem;
  color: #adbfdf;
  pointer-events: none;
}
.amount-unit.has-amount {
  justify-content: flex-start;
  gap: 0.22em;
  color: var(--ink);
}
.amount-unit.has-amount,
.amount-field :deep(input) {
  font-size: 2rem;
  font-weight: 700;
  letter-spacing: -0.04em;
}
.amount-width {
  visibility: hidden;
  white-space: pre;
  overflow: hidden;
  min-width: 0;
  max-width: calc(100% - 4rem);
}
.amount-field :deep(input) {
  padding-inline-end: calc(4rem + 16px);
}
@media (max-width: 550px) {
  .amount-unit {
    height: 60px;
  }
}
</style>
