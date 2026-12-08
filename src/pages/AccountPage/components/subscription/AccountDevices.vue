<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import AddOnCard from './AddOnCard.vue'
import { computed, ref, nextTick } from 'vue'
import { useAccountResource } from '@/composables/useAccountResource'
import { useAccountStore } from '@/stores/accountOverview'
import { useDisplay } from '@/composables/useDisplay'
import { api } from '@/services/apiClient'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import {
  LaptopIcon,
  PhoneIcon,
  TrashIcon,
  CloseIcon,
  AndroidIcon,
} from '@/components/icons'

const { t, locale } = useDisplay()
const account = useAccountStore()
const { data, state, retry } = useAccountResource('/subscription/devices')

const used = computed(() =>
  state.value === 'ready'
    ? data.value.length
    : account.subscription?.devices_count,
)
const limit = computed(() => account.subscription?.device_limit)
const remaining = computed(() =>
  Number.isInteger(used.value) && Number.isInteger(limit.value)
    ? Math.max(0, limit.value - used.value)
    : null,
)

const dialog = ref(null)
const canUpgrade = ref(false)
const upgrade = ref(null)

function focusUpgrade() {
  const target = upgrade.value?.$el?.querySelector?.(
    '.addon-grid button:not(:disabled)',
  )

  target?.focus()
}

const selected = ref(null)
const busy = ref(false)
const failed = ref(false)

async function remove(device) {
  if (busy.value || selected.value?.id !== device.id) return
  busy.value = true
  failed.value = false
  try {
    await api('/subscription/devices/' + encodeURIComponent(device.id), {
      method: 'DELETE',
      privateRequest: true,
    })
    dialog.value.close()
    retry()
  } catch {
    failed.value = true
  } finally {
    busy.value = false
  }
}

async function confirmRemoval(device, event) {
  event.currentTarget.focus({ preventScroll: true })
  selected.value = device
  failed.value = false
  await nextTick()
  dialog.value.showModal()
}

function date(value) {
  return new Date(value).toLocaleDateString(locale.value, {
    day: 'numeric',
    month: 'long',
  })
}
</script>
<template>
  <div class="account-grid">
    <section v-enter-view class="glass device-summary account-panel">
      <img src="/art/v2/device-art.webp" width="220" height="220" alt="" />
      <span class="eyebrow"
        ><i></i
        >{{
          remaining != null
            ? t('device_list_free_slots') + ' ' + remaining
            : t('common_devices')
        }}</span
      >
      <h2>
        {{
          used != null && limit != null
            ? t('common_count_of', { current: used, total: limit }) +
              (' ' + t('subscription_hero_devices'))
            : t('common_devices')
        }}
      </h2>
      <div
        v-if="used != null && limit > 0 && limit <= 10"
        class="device-meter"
        role="meter"
        :aria-label="t('device_list_used_slots')"
        :aria-valuenow="used"
        :aria-valuemax="limit"
        aria-valuemin="0"
      >
        <i v-for="n in limit" :key="n" :class="{ filled: n <= used }"></i>
      </div>
      <progress
        v-else-if="used != null && limit > 0"
        :value="used"
        :max="limit"
        :aria-label="t('device_list_used_slots')"
      />
      <p>{{ t('account_devices_help') }}</p>
      <div class="device-actions">
        <BaseButton v-if="canUpgrade" variant="primary" @click="focusUpgrade">{{
          t('device_list_increase_limit')
        }}</BaseButton>
        <BaseButton to="/account/connect">{{
          t('device_list_connect')
        }}</BaseButton>
      </div>
    </section>
    <AddOnCard
      ref="upgrade"
      kind="add_devices"
      @available="canUpgrade = $event"
    />
  </div>
  <section v-enter-view class="glass account-panel device-list">
    <h2>{{ t('account_connected_devices') }}</h2>
    <BaseAsyncNotice
      v-if="state === 'loading' || state === 'error'"
      :state="state"
      @retry="retry"
    >
      <template #loading>
        <CabinetSkeleton
          layout="rows"
          :count="3"
          class="device-list-skeleton"
        />
      </template>
    </BaseAsyncNotice>
    <p v-else-if="!data?.length">{{ t('account_no_devices') }}</p>
    <div v-if="data?.length" class="device-head" aria-hidden="true">
      <span>{{ t('device_list_device') }}</span>
      <span>{{ t('device_list_app') }}</span>
      <span>{{ t('common_selected') }}</span>
      <span>{{ t('device_list_last_seen') }}</span>
    </div>
    <article v-for="device in data" :key="device.id" class="account-list-row">
      <div class="device-name">
        <span class="device-icon"
          ><SvgIcon
            :icon="
              device.platform === 'android'
                ? AndroidIcon
                : device.platform === 'ios'
                  ? PhoneIcon
                  : LaptopIcon
            "
        /></span>
        <div>
          <b>{{ device.model || device.platform }}</b>
          <small>{{
            [device.platform, device.os_version].filter(Boolean).join(' · ')
          }}</small>
        </div>
      </div>
      <span class="device-meta"
        ><small>{{ t('device_list_app') }}</small
        ><i v-if="device.app" class="app-mark" aria-hidden="true">{{
          device.app[0]
        }}</i
        >{{ device.app || '—' }}</span
      >
      <span class="device-meta"
        ><small>{{ t('common_selected') }}</small
        ><time v-if="device.added_at" :datetime="device.added_at">{{
          date(device.added_at)
        }}</time
        ><template v-else>—</template></span
      >
      <span class="device-meta"
        ><small>{{ t('device_list_last_seen') }}</small
        ><time v-if="device.last_seen_at" :datetime="device.last_seen_at">{{
          date(device.last_seen_at)
        }}</time
        ><template v-else>—</template></span
      >
      <BaseButton
        class="remove-device"
        variant="plain"
        tone="danger"
        :aria-label="t('account_remove')"
        :title="t('account_remove') + ' · ' + (device.model || device.platform)"
        :disabled="busy"
        @click="confirmRemoval(device, $event)"
      >
        <SvgIcon :icon="TrashIcon" />
      </BaseButton>
    </article>
    <dialog
      v-dismiss-on-backdrop="!busy"
      ref="dialog"
      class="glass device-dialog"
      aria-labelledby="remove-device-title"
      @close="selected = null"
      @cancel="busy && $event.preventDefault()"
    >
      <template v-if="selected">
        <h2 id="remove-device-title">{{ t('device_list_remove_title') }}</h2>
        <BaseButton
          variant="plain"
          class="close-device-dialog"
          :disabled="busy"
          :aria-label="t('account_close')"
          @click="dialog.close()"
          ><SvgIcon :icon="CloseIcon"
        /></BaseButton>
        <div class="selected-device">
          <span class="device-icon"
            ><SvgIcon
              :icon="
                selected.platform === 'android'
                  ? AndroidIcon
                  : selected.platform === 'ios'
                    ? PhoneIcon
                    : LaptopIcon
              "
          /></span>
          <div>
            <b>{{ selected.model || selected.platform }}</b><small>{{
              [selected.platform, selected.os_version, selected.app]
                .filter(Boolean)
                .join(' · ')
            }}</small>
          </div>
        </div>
        <p>
          {{ t('device_list_removal_help') }}
        </p>
        <p v-if="failed" role="alert">{{ t('common_error') }}</p>
        <div class="dialog-actions">
          <BaseButton autofocus :disabled="busy" @click="dialog.close()">{{
            t('account_cancel')
          }}</BaseButton>
          <BaseButton
            :disabled="busy"
            class="confirm-remove"
            tone="danger-solid"
            @click="remove(selected)"
            ><SvgIcon :icon="TrashIcon" />{{ t('account_remove') }}</BaseButton
          >
        </div>
      </template>
    </dialog>
    <template v-if="state === 'ready' && remaining > 0">
      <RouterLink
        v-for="n in Math.min(remaining, 10)"
        :key="n"
        to="/account/connect"
        class="device-space"
        ><span aria-hidden="true">+</span
        >{{
          remaining > 10 && n === 10
            ? t('device_list_extra_slots') + ' ' + (remaining - 9)
            : t('device_list_empty_slot')
        }}
        {{ t('device_list_connect_hint') }}</RouterLink
      >
    </template>
  </section>
</template>
<style scoped>
.device-list-skeleton {
  --skeleton-row-height: 80px;
}
.device-summary {
  position: relative;
  overflow: hidden;
  min-height: clamp(210px, 17.65vw, 339px);
}
.device-summary img {
  float: right;
  width: clamp(72px, 16vw, 170px);
  max-width: 35%;
}
.device-summary h2 {
  margin-top: 16px;
}
.account-list-row {
  flex-wrap: wrap;
}
.cabinet-main .device-summary {
  background: #09152e url('/art/v2/device-summary.webp') center/100% 100%;
}
.device-summary h2 {
  font-size: clamp(1.7rem, 2.4vw, 2.5rem);
}
.device-summary progress {
  display: block;
  appearance: none;
  border: none;
  width: min(65%, 430px);
  height: 9px;
  margin: 16px 0;
  border-radius: 20px;
  overflow: hidden;
  background: #242c45;
}
progress::-webkit-progress-bar {
  background: #242c45;
}
progress::-webkit-progress-value {
  background: linear-gradient(90deg, #4681ff, #1fceca);
}
progress::-moz-progress-bar {
  background: linear-gradient(90deg, #4681ff, #1fceca);
}
.device-icon,
.device-space span {
  flex: none;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 14px;
  border: 1px solid var(--line);
}
.device-icon {
  background: #ffffff0b;
}
.device-space {
  padding-block: 16px;
  border-top: 1px solid var(--line);
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--muted);
  font-size: 0.9rem;
}
.device-space span {
  border-style: dashed;
}
.device-head,
.account-list-row {
  display: grid;
  grid-template-columns:
    minmax(180px, 2.4fr) minmax(70px, 0.8fr) minmax(76px, 0.85fr)
    minmax(110px, 1fr) auto;
  align-items: center;
  gap: 14px;
}
.device-head {
  padding: 8px 0;
  color: var(--muted);
  font-size: 0.78rem;
  font-weight: 600;
}
.device-name {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.device-name small {
  display: block;
  font-size: 0.8rem;
  color: var(--muted);
}
.device-meta {
  font-size: 0.85rem;
}
.device-meta small {
  display: none;
}
.device-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(520px, calc(100% - 32px));
  max-height: calc(90 * var(--layout-dvh));
  overflow: auto;
  padding: clamp(22px, 3vw, 34px);
  background: #0b132b;
  color: var(--ink);
}
.device-dialog::backdrop {
  background: #030614bb;
  backdrop-filter: blur(4px);
}
.dialog-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}
.selected-device {
  background: #ffffff0b;
  border-radius: 14px;
  padding: 16px;
}
@media (max-width: 1140px) {
  .device-head {
    display: none;
  }
  .account-list-row {
    display: flex;
    gap: 8px 16px;
  }
  .device-name {
    flex: 1 1 200px;
  }
  .device-meta small {
    display: block;
    font-size: 0.72rem;
    color: var(--muted);
  }
}
@media (max-width: 550px) {
  .device-dialog {
    inset: auto 0 0;
    width: 100%;
    margin: 0;
    border-radius: 24px 24px 0 0;
  }
}
.device-meter {
  display: flex;
  gap: 6px;
  max-width: min(65%, 430px);
  margin: 18px 0;
}
.device-meter i {
  flex: 1;
  height: 10px;
  border-radius: 8px;
  background: #232c40;
}
.device-meter .filled {
  background: linear-gradient(90deg, #497eff, #22cebd);
}
.device-summary img {
  width: min(35%, 220px);
  margin: -20px -10px 0 0;
}
.device-summary p {
  max-width: 440px;
}
.device-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.device-actions .button {
  margin-top: 5px;
}
.app-mark {
  display: inline-grid;
  place-items: center;
  vertical-align: middle;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  margin-right: 8px;
  background: #162244;
  border: 1px solid #35425e;
  color: #eef3ff;
  font-size: 0.7rem;
  font-style: normal;
}
.account-list-row .remove-device {
  --danger-button-text: #ffa7be;
  --danger-button-border: var(--line);
  --danger-button-fill: #ffffff0b;
  margin: 0;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
}
.account-list-row .remove-device svg {
  width: 16px;
  height: 16px;
}
.device-list .account-list-row {
  min-height: 80px;
}
.device-space {
  min-height: 80px;
}
@media (max-width: 600px) {
  .device-summary img {
    margin: 0;
  }
  .device-actions {
    display: grid;
    grid-template-columns: 1fr;
  }
  .device-actions .button {
    justify-content: center;
  }
  .device-list .account-list-row {
    padding: 14px 0;
  }
}
.device-list.account-panel {
  padding: clamp(18px, 2vw, 28px);
}
.device-dialog .close-device-dialog {
  position: absolute;
  top: 18px;
  right: 18px;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #ffffff0b;
}
.device-dialog > h2 {
  padding-right: 44px;
}
.selected-device {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 14px 0;
}
.selected-device .device-icon svg,
.close-device-dialog svg {
  width: 18px;
  height: 18px;
}
.selected-device small {
  display: block;
  color: var(--muted);
  font-size: 0.8rem;
}
.device-dialog .dialog-actions .button {
  margin: 0;
}
.device-dialog .confirm-remove {
  --danger-button-border: #fd7493;
  --danger-button-fill: linear-gradient(115deg, #f4557e, #d73360);
  flex: 1;
  display: flex;
  justify-content: center;
  gap: 8px;
}
.confirm-remove svg {
  width: 16px;
  height: 16px;
}
.device-dialog button:focus-visible,
.remove-device:focus-visible {
  outline: 3px solid #a6c4ff;
  outline-offset: 3px;
}
.device-dialog button:disabled {
  opacity: 0.55;
}
@media (max-width: 550px) {
  .device-dialog {
    max-width: none;
    padding-bottom: max(20px, env(safe-area-inset-bottom));
  }
  .dialog-actions {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-content: stretch;
  }
  .device-dialog .confirm-remove {
    grid-row: 1;
  }
  .device-dialog .button {
    width: 100%;
    justify-content: center;
  }
  .device-meta {
    overflow-wrap: anywhere;
  }
  .device-name {
    flex-basis: 100%;
  }
  .device-head + .account-list-row {
    border-top: 0;
  }
}
</style>
