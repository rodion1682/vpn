<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import { ref } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountResource } from '@/composables/useAccountResource'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CopyIcon } from '@/components/icons'

const { money } = useDisplay()
const { data, state, retry } = useAccountResource('/referral')
const code = ref(null)
const copied = ref(false)

async function copyCode() {
  try {
    await navigator.clipboard.writeText(data.value.code)
    copied.value = true
  } catch {
    code.value?.focus()
    code.value?.select()
  }
}
</script>
<template>
  <section v-enter-view class="glass account-panel invite-card">
    <h2>
      <img src="/art/v2/referral-icon.webp" width="46" height="46" alt="" />{{
        $t('account_invite')
      }}
    </h2>
    <BaseAsyncNotice v-if="state !== 'ready'" :state="state" @retry="retry">
      <template #loading>
        <CabinetSkeleton layout="fields" :count="1" />
      </template>
    </BaseAsyncNotice>
    <template v-else>
      <p v-if="data.reward_per_friend">
        {{ money(data.reward_per_friend) }}
        {{ $t('referral_invite_reward_help') }}
      </p>
      <div v-if="data.code" class="invite-code">
        <input
          ref="code"
          :aria-label="$t('referral_invite_code')"
          readonly
          :value="data.code"
        />
        <BaseButton @click="copyCode"
          ><SvgIcon :icon="CopyIcon" />{{
            copied ? $t('referral_invite_copied') : $t('connection_help_copy')
          }}</BaseButton
        >
      </div>
      <div class="invite-foot">
        <span
          >{{ $t('account_invited') }} {{ data.invited_count }}
          {{ $t('referral_invite_paid') }} {{ data.paid_count }}</span
        >
        <RouterLink to="/account/referrals">{{
          $t('referral_invite_details')
        }}</RouterLink>
      </div>
    </template>
  </section>
</template>
<style scoped>
.invite-card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
}
.invite-card h2,
.invite-code,
.invite-foot {
  display: flex;
  align-items: center;
  gap: 12px;
}
.invite-card h2 {
  font-size: 1.24rem;
  font-weight: 600;
  margin: 0 0 12px;
}
.invite-card h2 img {
  width: 60px;
  margin: -10px 0 -8px -8px;
}
.invite-code {
  padding: 5px 5px 5px 14px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: #ffffff0d;
  gap: 6px;
}
.invite-code:has(input:focus) {
  background-color: var(--field-focus-fill);
}
.invite-code input {
  min-width: 0;
  width: 100%;
  font-weight: 650;
  letter-spacing: 0.07em;
  color: inherit;
  background: transparent;
}
.invite-code .button {
  margin: 0;
  padding: 8px 12px;
  font-size: 0.8rem;
}
.invite-foot {
  margin-top: auto;
  padding-top: 24px;
  justify-content: space-between;
  flex-wrap: wrap;
  font-size: 0.85rem;
  color: var(--muted);
}
.invite-foot a {
  color: #b4cfff;
}
</style>
