<script setup>
import { computed, nextTick, onWatcherCleanup, ref, useId, watch } from 'vue'
import BaseAmountInput from '@/components/base/BaseAmountInput.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseForm from '@/components/base/BaseForm.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CalendarIcon } from '@/components/icons'
import { useDisplay } from '@/composables/useDisplay'
import { toMinorUnits } from '@/utils/formatPrice'

const props = defineProps({
  date: Boolean,
  from: { type: String, default: '' },
  to: { type: String, default: '' },
})
const emit = defineEmits(['apply'])

const { t, locale } = useDisplay()
const open = ref(false)
const fromDraft = ref('')
const toDraft = ref('')
const root = ref(null)
const panel = ref(null)
const trigger = ref(null)
const id = useId()

const isReversed = computed(
  () =>
    !props.date &&
    fromDraft.value !== '' &&
    toDraft.value !== '' &&
    toMinorUnits(fromDraft.value) > toMinorUnits(toDraft.value),
)
const dateFormat = computed(
  () =>
    new Intl.DateTimeFormat(locale.value, {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }),
)
const valueLabel = computed(() => {
  if (props.date) {
    if (!props.from && !props.to) return t('deposits_date_range')

    return t('deposits_date_range_value', {
      from: formatDate(props.from),
      to: formatDate(props.to),
    })
  }
  return t('deposits_amount_range_value', {
    from: props.from || '-',
    to: props.to || '-',
  })
})

watch(open, trackOutsidePress)

function formatDate(value) {
  return value ? dateFormat.value.format(new Date(value)) : '-'
}

function toggle() {
  if (open.value) {
    dismiss()
    return
  }

  fromDraft.value = props.from
  toDraft.value = props.to
  open.value = true
  nextTick(() => panel.value?.querySelector('input')?.focus())
}

function dismiss() {
  open.value = false
  trigger.value?.$el.focus()
}

function trackOutsidePress(expanded) {
  if (!expanded) return

  const controller = new AbortController()
  document.addEventListener('pointerdown', closeOnOutsidePress, {
    capture: true,
    signal: controller.signal,
  })
  onWatcherCleanup(() => controller.abort())
}

function closeOnOutsidePress(event) {
  if (!root.value?.contains(event.target)) open.value = false
}

function closeWhenTabLeaves() {
  requestAnimationFrame(() => {
    if (root.value && !root.value.contains(document.activeElement))
      open.value = false
  })
}

function closeOnEscape(event) {
  if (!open.value) return
  event.preventDefault()
  event.stopPropagation()
  dismiss()
}

function apply() {
  if (isReversed.value) return
  emit('apply', fromDraft.value, toDraft.value)
  dismiss()
}

function reset() {
  fromDraft.value = ''
  toDraft.value = ''
  apply()
}
</script>

<template>
  <div
    ref="root"
    class="deposit-range"
    @keydown.tab="closeWhenTabLeaves"
    @keydown.esc="closeOnEscape"
  >
    <BaseButton
      ref="trigger"
      class="range-trigger"
      :aria-expanded="open"
      :aria-controls="id"
      @click="toggle"
    >
      <SvgIcon v-if="date" :icon="CalendarIcon" />
      <span>{{ valueLabel }}</span>
    </BaseButton>
    <Transition name="popover">
      <div v-show="open" :id="id" ref="panel" :inert="!open" class="range-menu">
        <BaseForm class="range-form" @submit="apply">
          <template v-if="date">
            <BaseInput
              v-model="fromDraft"
              type="date"
              :label="t('deposits_date_from')"
              :max="toDraft || undefined"
              :validate-success="false"
              :range-message="t('field_validation_date_range')"
            />
            <BaseInput
              v-model="toDraft"
              type="date"
              :label="t('deposits_date_to')"
              :min="fromDraft || undefined"
              :validate-success="false"
              :range-message="t('field_validation_date_range')"
            />
          </template>
          <template v-else>
            <BaseAmountInput
              v-model="fromDraft"
              :label="t('deposits_amount_min')"
              :validate-success="false"
            />
            <BaseAmountInput
              v-model="toDraft"
              :label="t('deposits_amount_max')"
              :validate-success="false"
              :error="
                isReversed ? t('deposits_invalid_amount_range') : undefined
              "
            />
          </template>
          <div class="range-actions">
            <BaseButton type="submit" :disabled="isReversed">{{
              t('promo_apply')
            }}</BaseButton>
            <BaseButton variant="link" @click="reset">{{
              t('deposits_filter_reset')
            }}</BaseButton>
          </div>
        </BaseForm>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.deposit-range {
  position: relative;
  min-width: 0;
}
.range-trigger.button {
  width: 100%;
  min-height: 44px;
  margin: 0;
  justify-content: flex-start;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 14px;
  font-size: 0.875rem;
  font-weight: 500;
  text-align: start;
}
.range-trigger span {
  overflow-wrap: anywhere;
}
.range-trigger svg {
  flex: none;
  width: 16px;
  height: 16px;
}
.range-menu {
  position: absolute;
  z-index: 4;
  inset-block-start: calc(100% + 6px);
  inset-inline-start: 0;
  width: min(260px, 100cqi);
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: #151c2d;
  box-shadow: 0 10px 24px #02061780;
}
.range-form {
  display: grid;
  gap: 10px;
}
.range-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 12px;
}
.range-actions .button {
  margin: 0;
}
</style>
