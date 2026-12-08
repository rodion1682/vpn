<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import CabinetPageSkeleton from '@/pages/AccountPage/components/CabinetPageSkeleton.vue'
import { computed, nextTick, onMounted, onScopeDispose, ref } from 'vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import ClientDownloads from '@/components/clients/ClientDownloads.vue'
import ConnectionSteps from '@/components/clients/ConnectionSteps.vue'
import { platforms as platformInfo } from '@/components/clients/platforms'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { LinkIcon, CopyIcon, DownloadIcon } from '@/components/icons'
import { api } from '@/services/apiClient'
import { useDisplay } from '@/composables/useDisplay'

const props = defineProps({ open: Boolean, compact: Boolean })

const { t } = useDisplay()
const connection = ref(null)
const state = ref('idle')
const copied = ref(false)
const manual = ref(null)
const manualFallback = ref(false)
const platform = ref('')
const resetState = ref('idle')
const controller = new AbortController()

onScopeDispose(() => controller.abort())

const platforms = computed(() => [
  ...new Set(
    connection.value?.apps.flatMap(app =>
      app.downloads.map(row => row.platform),
    ) || [],
  ),
])
const downloadableQr = computed(() => {
  const src = connection.value?.qr_code
  if (!src) return ''
  try {
    const url = new URL(src, location.origin)
    return url.origin === location.origin ||
      /^data:image\/(png|jpeg|webp);base64,/i.test(src)
      ? url.href
      : ''
  } catch {
    return ''
  }
})

async function load() {
  state.value = 'loading'
  try {
    const data = await api('/subscription/connect', {
      privateRequest: true,
      signal: controller.signal,
    })
    if (controller.signal.aborted) return
    connection.value = data
    platform.value = platforms.value[0] || ''
    state.value = 'ready'
  } catch {
    if (!controller.signal.aborted) state.value = 'error'
  }
}

function canOpen(app) {
  try {
    const u = new URL(app.deep_link)
    return (
      u.protocol === 'https:' ||
      (['happ', 'hiddify'].includes(app.client) &&
        u.protocol === app.client + ':')
    )
  } catch {
    return false
  }
}

async function reset() {
  if (resetState.value === 'loading') return
  resetState.value = 'loading'
  try {
    const result = await api('/subscription/connect/reset', {
      method: 'POST',
      privateRequest: true,
    })
    if (controller.signal.aborted) return
    connection.value = result
    copied.value = false
    resetState.value = 'ready'
  } catch {
    resetState.value = 'error'
  }
}

async function copy() {
  try {
    await navigator.clipboard.writeText(connection.value.subscription_url)
    copied.value = true
  } catch {
    if (props.compact) {
      manualFallback.value = true
      await nextTick()
    }
    manual.value?.focus()
    manual.value?.select()
  }
}

onMounted(() => {
  if (props.open) load()
})
</script>
<template>
  <div class="connect-box">
    <BaseButton v-if="state === 'idle'" variant="primary" @click="load"
      >{{ t('common_nav_apps') }} →</BaseButton
    >
    <CabinetPageSkeleton
      v-else-if="state === 'loading' && !compact"
      page="connect"
    />
    <BaseAsyncNotice v-else-if="state !== 'ready'" :state="state" @retry="load">
      <template #loading>
        <div class="glass account-panel">
          <CabinetSkeleton heading action />
        </div>
      </template>
    </BaseAsyncNotice>
    <section
      v-else-if="compact"
      v-enter-view
      class="glass account-panel quick-connect"
    >
      <header>
        <img src="/art/v2/connect-icon.webp" width="42" height="42" alt="" />
        <div>
          <h2>{{ t('account_connect') }}</h2>
          <small>{{ t('account_link_active') }}</small>
        </div>
      </header>
      <template v-for="(app, index) in connection.apps" :key="app.client">
        <BaseButton
          v-if="canOpen(app)"
          :href="app.deep_link"
          :variant="index === 0 ? 'primary' : 'secondary'"
          wide
          >{{ t('common_open_client', { name: app.name }) }}</BaseButton
        >
      </template>
      <BaseButton
        v-if="connection.subscription_url"
        wide
        variant="text"
        @click="copy"
        ><SvgIcon :icon="CopyIcon" />{{
          t(copied ? 'common_copied' : 'common_copy_link')
        }}</BaseButton
      >
      <BaseInput
        v-if="manualFallback"
        ref="manual"
        :model-value="connection.subscription_url"
        :label="t('common_link_manual')"
        readonly
      />
    </section>
    <template v-else>
      <div class="connection-layout">
        <section
          v-if="connection.apps.some(canOpen)"
          v-enter-view
          class="glass account-panel open-on-phone"
        >
          <span class="eyebrow"><i></i>{{ t('account_link_active') }}</span>
          <h2>{{ t('connection_help_phone') }}</h2>
          <p>{{ t('connection_help_open_installed') }}</p>
          <template v-for="(app, index) in connection.apps" :key="app.client">
            <BaseButton
              v-if="canOpen(app)"
              :variant="index ? 'secondary' : 'primary'"
              :href="app.deep_link"
              wide
              >{{ t('common_open_client', { name: app.name }) }}</BaseButton
            >
          </template>
        </section>
        <section v-enter-view class="glass account-panel connection-link">
          <div v-if="connection.qr_code" class="qr-column desktop-link">
            <img
              :src="connection.qr_code"
              width="232"
              height="232"
              :alt="t('common_scan')"
            />
            <BaseButton
              v-if="downloadableQr"
              :href="downloadableQr"
              download="TunnelVPN-QR"
              ><SvgIcon :icon="DownloadIcon" />{{
                t('connection_help_download_qr')
              }}</BaseButton
            >
          </div>
          <div class="link-details">
            <span class="eyebrow desktop-link"
              ><i></i>{{ t('account_link_active') }}</span
            >
            <h2 class="desktop-link">{{ t('connection_help_scan_qr') }}</h2>
            <p class="desktop-link">
              {{ t('connection_help_scan_instructions') }}
            </p>
            <h2 class="phone-link-title">
              {{ t('connection_help_app_link') }}
            </h2>
            <div class="link-copy">
              <BaseInput
                ref="manual"
                :icon="LinkIcon"
                :label="t('connection_help_copy_instead')"
                readonly
                :model-value="connection.subscription_url"
                tabindex="-1"
              />
              <BaseButton
                variant="primary"
                :aria-label="t('account_copy_referral')"
                @click="copy"
              >
                <SvgIcon :icon="CopyIcon" />
                <span>{{ t('connection_help_copy') }}</span>
              </BaseButton>
            </div>
            <small v-if="copied" role="status">{{ t('common_copied') }}</small>
            <p class="phone-link-title manual-hint">
              {{ t('connection_help_paste_hint') }}
            </p>
            <div class="desktop-link client-actions">
              <template
                v-for="(app, index) in connection.apps"
                :key="app.client"
              >
                <BaseButton
                  v-if="canOpen(app)"
                  :href="app.deep_link"
                  :variant="index ? 'secondary' : 'primary'"
                  >{{ t('common_open_client', { name: app.name }) }}</BaseButton
                >
              </template>
            </div>
          </div>
        </section>
        <section
          v-if="connection.qr_code"
          v-enter-view
          class="glass account-panel phone-qr"
        >
          <h2>{{ t('connection_help_other_device') }}</h2>
          <img
            :src="connection.qr_code"
            :alt="t('common_scan')"
            width="200"
            height="200"
          />
          <BaseButton
            v-if="downloadableQr"
            :href="downloadableQr"
            download="TunnelVPN-QR"
            wide
            ><SvgIcon :icon="DownloadIcon" />{{
              t('connection_help_download_qr')
            }}</BaseButton
          >
        </section>
        <section v-enter-view class="glass account-panel reset-link">
          <header class="reset-title">
            <img src="/art/v2/reset-key.webp" width="54" height="54" alt="" />
            <h2>{{ t('connection_help_reissue') }}</h2>
          </header>
          <p>{{ t('account_reset_hint') }}</p>
          <template v-if="resetState === 'confirm' || resetState === 'loading'">
            <BaseButton
              tone="danger"
              :disabled="resetState === 'loading'"
              @click="reset"
              >{{ t('account_confirm_reset') }}</BaseButton
            >
            <BaseButton
              :disabled="resetState === 'loading'"
              @click="resetState = 'idle'"
              >{{ t('account_cancel') }}</BaseButton
            >
          </template>
          <BaseButton v-else tone="danger" @click="resetState = 'confirm'">{{
            t('account_reset_link')
          }}</BaseButton>
          <p
            v-if="resetState === 'ready' || resetState === 'error'"
            role="status"
          >
            {{ t(resetState === 'ready' ? 'account_saved' : 'common_error') }}
          </p>
        </section>
        <section v-enter-view class="glass account-panel connection-apps">
          <h2>{{ t('account_apps_guide') }}</h2>
          <div class="filter-links">
            <BaseButton
              v-for="name in platforms"
              :key="name"
              variant="pill"
              :show-selection="false"
              :aria-pressed="platform === name"
              @click="platform = name"
              ><SvgIcon
                v-if="platformInfo[name]"
                :icon="platformInfo[name].icon"
              />{{ platformInfo[name]?.name || name }}</BaseButton
            >
          </div>
          <div class="instructions-body">
            <div class="connection-clients">
              <p class="client-caption">
                {{ t('connection_help_download_for') }}
                {{ platformInfo[platform]?.name || platform }}
              </p>
              <article
                v-for="app in connection.apps"
                :key="app.client"
                class="client-row"
              >
                <span class="app-monogram" aria-hidden="true">{{
                  app.name?.[0]
                }}</span>
                <div class="app-name">
                  <h3>{{ app.name }}</h3>
                  <small>{{ platformInfo[platform]?.name || platform }}</small>
                </div>
                <ClientDownloads
                  :downloads="
                    app.downloads.filter(d => d.platform === platform)
                  "
                  show-store
                />
              </article>
            </div>
            <div class="platform-instructions">
              <p v-if="platform" class="client-caption">
                {{
                  t('connection_help_instructions_for', {
                    platform: platformInfo[platform]
                      ? t(platformInfo[platform].devicesKey)
                      : platform,
                  })
                }}
              </p>
              <ConnectionSteps :platform="platform" />
            </div>
          </div>
          <RouterLink to="/how-it-works#guide-connect"
            >{{ t('site_full_guide') }} →</RouterLink
          >
        </section>
      </div>
    </template>
  </div>
</template>
<style scoped>
.quick-connect {
  display: grid;
  gap: 10px;
}
.quick-connect header {
  display: flex;
  gap: 12px;
  align-items: center;
}
.quick-connect header h2,
.quick-connect .button {
  margin: 0;
}
.quick-connect small {
  color: var(--cyan);
}
.quick-connect .button,
.quick-connect .text-btn {
  justify-content: center;
}
.connect-box {
  margin-top: 0;
}
.connection-qr,
.connection-clients {
  display: flex;
  align-items: center;
  gap: 22px;
  flex-wrap: wrap;
  margin: 20px 0;
}
.connection-qr > div {
  flex: 1 1 200px;
}
.connection-qr img {
  background: white;
  border-radius: 16px;
  padding: 8px;
}
.connection-qr h2 {
  font-size: clamp(1.2rem, 1.8vw, 1.65rem);
}
.connection-clients article {
  flex: 1 1 200px;
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: #ffffff09;
}
.reset-link h2 {
  margin-top: 12px;
}
.cabinet-main .connection-link {
  background: #09142d url('/art/v2/link-card.webp') center / 100% 100%;
}
.cabinet-main .reset-link {
  background: #09142d url('/art/v2/qr-card.webp') center/100% 100%;
}
.cabinet-main .connection-apps {
  background: #09142d url('/art/v2/clients-card.webp') center/100% 100%;
}
.connection-layout {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: 24px;
}
.connection-apps {
  grid-column: 1/-1;
}
.connection-apps .connection-steps {
  margin: 24px 0;
}
@media (min-width: 821px) and (max-width: 1100px) {
  .connection-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
.open-on-phone,
.phone-qr,
.phone-link-title {
  display: none;
}
@media (max-width: 820px) {
  .connection-layout {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .open-on-phone,
  .phone-link-title,
  .phone-qr {
    display: block;
  }
  .cabinet-main .open-on-phone {
    background: #09152e url('/art/v2/phone-connection.webp') center/100% 100%;
  }
  .open-on-phone h2 {
    font-size: 1.55rem;
    line-height: 1.17;
    margin-block: 14px;
    max-width: 15ch;
  }
  .desktop-link {
    display: none;
  }
  .phone-qr img {
    display: block;
    border: 10px solid white;
    border-radius: 20px;
    background: white;
    margin: 18px auto 4px;
    max-width: 100%;
  }
  .reset-link {
    order: 1;
  }
  .connection-clients {
    display: grid;
    gap: 12px;
  }
  .connection-clients article {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
}
.connection-link {
  display: flex;
  align-items: flex-start;
  gap: clamp(16px, 1.7vw, 32px);
  min-height: 414px;
}
.qr-column {
  flex: 0 1 232px;
  min-width: 0;
  display: grid;
  justify-items: center;
  gap: 14px;
}
.qr-column img {
  width: 100%;
  height: auto;
  aspect-ratio: 1;
  border: 14px solid white;
  border-radius: 22px;
  background: #fff;
}
.qr-column .button {
  margin: 0;
  font-size: 0.875rem;
  justify-content: center;
}
.link-details {
  min-width: 0;
  flex: 1 1 300px;
}
.link-details h2.desktop-link {
  font-size: clamp(1.35rem, 1.6vw, 1.8rem);
  line-height: 1.15;
  letter-spacing: -0.04em;
  margin: 16px 0;
}
.link-copy {
  position: relative;
  min-width: 0;
}
.link-copy .button {
  position: absolute;
  right: 5px;
  bottom: 5px;
  min-height: 44px;
  margin: 0;
  padding: 8px 14px;
  gap: 6px;
  justify-content: center;
  font-size: 0.875rem;
}
.link-copy :deep(input) {
  min-height: 56px;
  padding-right: 140px;
  text-overflow: ellipsis;
}
.link-copy :deep(input[readonly]:enabled:hover) {
  border-color: var(--line);
}
.link-copy :deep(input:focus) {
  outline: none;
}
.client-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.reset-title {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 12px;
}
.reset-title h2 {
  margin: 0;
}
.reset-link {
  display: flex;
  flex-direction: column;
}
.reset-link > .button {
  justify-content: center;
  margin-top: auto;
}
.reset-link > .button + .button {
  margin-top: 8px;
}
.connection-apps {
  display: grid;
  grid-template-columns: 1fr auto;
  align-content: start;
  align-items: center;
  gap: 20px;
}
.connection-apps > h2,
.connection-apps .filter-links {
  margin: 0;
}
.connection-apps .filter-links {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
}
.connection-apps .filter-links button {
  border: 0;
  background: #ffffff0b;
  border-radius: 12px;
}
.connection-apps .filter-links button[aria-pressed='true'] {
  color: #10203a;
  background: white;
}
.instructions-body {
  grid-column: 1/-1;
  display: grid;
  grid-template-columns: minmax(0, 0.84fr) minmax(0, 1.16fr);
  gap: clamp(18px, 2vw, 40px);
  align-items: start;
}
.connection-clients,
.connection-apps .connection-steps {
  display: grid;
  gap: 10px;
  margin: 0;
}
.client-caption {
  margin: 0;
  color: var(--muted);
  font-size: 0.875rem;
}
.connection-clients .client-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  margin: 0;
  padding: 16px;
}
.app-monogram {
  display: grid;
  place-items: center;
  min-width: 44px;
  height: 44px;
  background: #18254a;
  border: 1px solid var(--line);
  border-radius: 12px;
  font-weight: 700;
}
.app-name {
  margin-right: auto;
}
.app-name h3 {
  font-size: 1rem;
}
.app-name small {
  font-size: 0.75rem;
  color: var(--muted);
}
.connection-clients :deep(.download-list) {
  margin: 0;
}
.connection-apps > a {
  grid-column: 1/-1;
  font-size: 0.8rem;
  color: var(--muted);
  justify-self: end;
}
@media (min-width: 821px) and (max-width: 1450px) {
  .connection-link {
    flex-wrap: wrap;
  }
  .qr-column {
    flex: 0 1 155px;
  }
  .connection-apps {
    grid-template-columns: 1fr;
  }
  .connection-apps .filter-links {
    justify-content: flex-start;
  }
  .instructions-body {
    grid-template-columns: 1fr 1fr;
  }
  .client-row {
    flex-wrap: wrap;
  }
}
@media (max-width: 820px) {
  .link-details .desktop-link,
  .qr-column.desktop-link {
    display: none;
  }
  .connection-link {
    min-height: 0;
    display: block;
  }
  .link-copy .button span,
  .link-copy :deep(.field-heading) {
    position: absolute;
    clip-path: inset(50%);
    width: 1px;
    height: 1px;
    overflow: hidden;
  }
  .link-copy .button {
    min-width: 44px;
  }
  .link-copy :deep(input) {
    padding-right: 60px;
  }
  .manual-hint {
    margin: 12px 0 0;
    font-size: 0.82rem;
    color: var(--muted);
  }
  .connection-apps,
  .instructions-body {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
  .client-caption {
    display: none;
  }
  .connection-apps .filter-links {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 4px;
  }
  .connection-apps .filter-links button {
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 4px;
    min-height: 54px;
    padding: 4px 1px;
    font-size: 0.65rem;
  }
  .connection-apps .connection-steps {
    margin-top: 12px;
    gap: 20px;
  }
  .reset-link {
    min-height: 235px;
  }
  .open-on-phone .button,
  .phone-qr .button {
    justify-content: center;
  }
  .open-on-phone .button {
    min-height: 52px;
  }
}
@media (max-width: 820px) {
  .cabinet-main .open-on-phone {
    background: #091029 url('/art/v2/phone-connect.webp') center/100% 100%;
  }
  .cabinet-main .connection-link {
    background: #080d22 url('/art/v2/phone-link.webp') center/100% 100%;
  }
  .cabinet-main .phone-qr {
    background: #080d22 url('/art/v2/phone-qr.webp') center/100% 100%;
  }
  .cabinet-main .connection-apps {
    background: #080d22 url('/art/v2/phone-apps.webp') center/100% 100%;
  }
  .cabinet-main .reset-link {
    background: #080d22 url('/art/v2/phone-reset.webp') center/100% 100%;
  }
  .connection-clients .client-row {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr) auto;
    gap: 8px;
    padding: 12px;
  }
  .client-row .app-monogram {
    min-width: 40px;
  }
  .client-row :deep(.download-list a) {
    max-width: 142px;
    white-space: normal;
    text-align: center;
  }
}

.link-details > p.desktop-link,
.reset-link > p {
  font-size: 0.9375rem;
  line-height: 1.55;
}
.link-details .eyebrow,
.open-on-phone .eyebrow {
  min-height: 30px;
  padding: 5px 12px;
  font-size: 0.8125rem;
  line-height: 18px;
  background: #5da8b81c;
}
.connection-apps :deep(.connection-steps li) {
  align-items: flex-start;
}
.connection-apps :deep(.connection-steps p) {
  font-size: 0.875rem;
  margin-bottom: 0;
}
.platform-instructions > .client-caption {
  margin-bottom: 12px;
}
.connection-apps .filter-links button {
  min-height: 40px;
  padding-inline: 14px;
  font-size: 0.875rem;
}
.reset-link > .button {
  min-height: 48px;
}
.reset-link > .button + .button {
  background: #ffffff0a;
  border-color: var(--line);
  color: var(--ink);
}
@media (min-width: 821px) {
  .cabinet-main .reset-link {
    padding: 28px;
  }
  .reset-title img {
    width: 60px;
    margin: -10px 0 -8px -8px;
  }
  .connection-apps {
    row-gap: 16px;
  }
  .connection-clients .client-row {
    min-height: 84px;
  }
  .connection-apps :deep(.connection-steps) {
    gap: 18px;
  }
}
@media (max-width: 820px) {
  .cabinet-main .open-on-phone {
    padding: 22px;
  }
  .open-on-phone p {
    margin: 0;
    font-size: 0.875rem;
  }
  .open-on-phone .button + .button {
    margin-top: 12px;
  }
  .connection-layout .phone-link-title:not(.manual-hint),
  .phone-qr h2,
  .connection-apps > h2,
  .quick-connect header h2,
  .reset-title h2 {
    font-size: 1.125rem;
    font-weight: 600;
    line-height: 1.2;
  }
  .connection-apps .filter-links button {
    padding: 4px 1px;
    min-height: 56px;
    font-size: 0.6875rem;
  }
  .connection-apps :deep(.connection-steps li) {
    gap: 14px;
  }
  .connection-apps :deep(.connection-steps h3) {
    line-height: 1.35;
  }
  .quick-connect {
    padding: 18px 20px;
  }
  .quick-connect header img {
    width: 52px;
    margin: -6px 0 -6px -6px;
  }
  .quick-connect .text-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 28px;
    text-decoration: none;
  }
  .reset-link {
    min-height: 256px;
  }
}
</style>
