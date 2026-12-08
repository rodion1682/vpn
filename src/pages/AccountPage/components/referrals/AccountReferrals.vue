<script setup>
import CabinetPageSkeleton from '@/pages/AccountPage/components/CabinetPageSkeleton.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { useDisplay } from '@/composables/useDisplay'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CopyIcon, LinkIcon, TagIcon } from '@/components/icons'
import { computed, ref } from 'vue'
import { useAccountResource } from '@/composables/useAccountResource'

function displayDate(value) {
  return new Date(value).toLocaleDateString(locale.value, {
    day: 'numeric',
    month: 'long',
  })
}

const { t, money, locale } = useDisplay()
const copied = ref('')
const codeInput = ref(null)
const linkInput = ref(null)
const { data, state, retry } = useAccountResource('/referral')
const rewardLabels = computed(() => ({
  pending: t('referrals_page_pending'),
  credited: t('referrals_page_credited'),
  cancelled: t('referrals_page_cancelled'),
}))

async function copy(key) {
  try {
    await navigator.clipboard.writeText(data.value[key])
    copied.value = key
  } catch {
    const field = key === 'link' ? linkInput.value : codeInput.value
    field?.focus()
    field?.select()
  }
}
</script>
<template>
  <CabinetPageSkeleton v-if="state === 'loading'" page="referrals" />
  <BaseAsyncNotice
    v-else-if="state !== 'ready'"
    :state="state"
    @retry="retry"
  />
  <template v-else>
    <div class="account-grid">
      <section v-enter-view class="glass account-panel invite-panel">
        <img src="/art/v2/gift.webp" alt="" width="230" height="230" />
        <h2 v-if="data.reward_per_friend">
          {{ money(data.reward_per_friend) }}
          {{ t('referrals_page_per_friend') }}
          <em>{{ t('referrals_page_invited_friend') }}</em>
        </h2>
        <h2 v-else>{{ t('account_invite') }}</h2>
        <p>
          {{ t('referrals_page_how_it_works') }}
        </p>
        <div v-if="data.link" class="copy-field">
          <BaseInput
            ref="linkInput"
            :icon="LinkIcon"
            :label="t('account_invite_link')"
            :model-value="data.link"
            readonly
          />
          <BaseButton
            variant="primary"
            :aria-label="t('account_copy_referral')"
            @click="copy('link')"
          >
            <SvgIcon :icon="CopyIcon" />
            <span>{{
              copied === 'link' ? t('common_copied') : t('connection_help_copy')
            }}</span>
          </BaseButton>
        </div>
        <div v-if="data.code" class="copy-field">
          <BaseInput
            ref="codeInput"
            :icon="TagIcon"
            :label="t('referrals_page_or_code')"
            :model-value="data.code"
            readonly
          />
          <BaseButton
            :aria-label="t('referrals_page_copy_code')"
            @click="copy('code')"
          >
            <SvgIcon :icon="CopyIcon" />
            <span>{{
              copied === 'code' ? t('common_copied') : t('connection_help_copy')
            }}</span>
          </BaseButton>
        </div>
        <span v-if="copied" role="status" class="sr-only">{{
          t('common_copied')
        }}</span>
      </section>
      <section v-enter-view class="glass account-panel referral-statistics">
        <h2>{{ t('referrals_page_statistics') }}</h2>
        <article
          v-for="[label, value, art] in [
            ['invited', data.invited_count, 'person-icon'],
            ['paid', data.paid_count, 'shield'],
            ['bonus', money(data.rewards_total), 'wallet'],
          ]"
          :key="label"
          class="key-row"
        >
          <img
            :src="'/art/v2/' + art + '.webp'"
            width="40"
            height="40"
            alt=""
          />
          <small>{{
            label === 'bonus'
              ? t('referrals_page_total')
              : t('account_' + label)
          }}</small>
          <strong>{{ value }}</strong>
        </article>
        <p class="reward-explainer">
          {{ t('referrals_page_refund_help') }}
        </p>
      </section>
    </div>
    <section v-enter-view class="glass account-panel friends-panel">
      <h2>{{ t('referrals_page_friends') }}</h2>
      <p v-if="!data.rewards.length">{{ t('account_no_rewards') }}</p>
      <div v-if="data.rewards.length" class="reward-table">
        <div class="reward-row reward-head">
          <span>{{ t('referrals_page_friend') }}</span>
          <span>{{ t('referrals_page_registered') }}</span>
          <span>{{ t('referrals_page_bonus_status') }}</span>
          <span>{{ t('referrals_page_bonus') }}</span>
        </div>
        <article class="reward-row" v-for="row in data.rewards" :key="row.id">
          <span class="reward-friend"
            ><i aria-hidden="true">{{
              (row.friend_name || row.friend_email || '•')
                .slice(0, 1)
                .toUpperCase()
            }}</i
            ><span
              ><b v-if="row.friend_name">{{ row.friend_name }}</b
              >{{ row.friend_email }}</span
            ></span
          >
          <time v-if="row.created_at" :datetime="row.created_at">{{
            displayDate(row.created_at)
          }}</time>
          <span v-else>—</span>
          <div>
            <span class="reward-status" :class="row.status">{{
              rewardLabels[row.status] || row.status
            }}</span>
            <small v-if="row.credited_at">{{
              displayDate(row.credited_at)
            }}</small>
          </div>
          <b>{{
            row.status === 'cancelled'
              ? '—'
              : (row.status === 'credited' ? '+' : '') + money(row.reward)
          }}</b>
        </article>
      </div>
    </section>
  </template>
</template>

<style scoped>
.cabinet-main .invite-panel {
  background: #09152e url('/art/v2/invite-panel.webp') center/100% 100%;
}
.cabinet-main .referral-statistics {
  background: #09152e url('/art/v2/statistics-panel.webp') center/100% 100%;
}
.invite-panel h2 {
  font-size: clamp(1.45rem, 2.1vw, 2.3rem);
  line-height: 1.12;
}
.invite-panel em {
  color: #91caff;
  font-style: normal;
}
.copy-field {
  clear: both;
  position: relative;
  margin-top: 16px;
}
.copy-field :deep(input) {
  min-height: 56px;
  padding-inline-end: 150px;
}
.copy-field .button {
  position: absolute;
  bottom: 6px;
  right: 6px;
  height: 44px;
  margin: 0;
  gap: 8px;
}
.referral-statistics {
  display: flex;
  flex-direction: column;
}
.referral-statistics .key-row {
  display: grid;
  grid-template-columns: 44px 1fr auto;
  align-items: center;
  gap: 12px;
  min-height: 68px;
}
.referral-statistics strong {
  font-size: clamp(1.3rem, 2vw, 1.9rem);
}
.reward-explainer {
  margin-top: auto;
  padding-top: 24px;
  color: var(--muted);
  font-size: 0.84rem;
}
.reward-friend {
  display: flex;
  align-items: center;
  gap: 14px;
}
.reward-friend i {
  flex: none;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  font-style: normal;
  background: #ffffff13;
}
.reward-friend b {
  display: block;
}
.reward-row > b {
  text-align: end;
}
.reward-row:has(.credited) > b {
  color: #3be3cf;
}
@media (max-width: 600px) {
  .copy-field .button span {
    display: none;
  }
  .copy-field .button {
    width: 44px;
    padding: 0;
  }
  .copy-field :deep(input) {
    padding-inline-end: 56px;
  }
}
.reward-row {
  display: grid;
  grid-template-columns:
    minmax(0, 2fr) minmax(100px, 0.7fr) minmax(140px, 0.9fr)
    auto;
  gap: 16px;
  padding: 16px 0;
  align-items: center;
  border-top: 1px solid var(--line);
  font-size: 0.9rem;
}
.reward-head {
  padding-top: 0;
  border-top: none;
  color: var(--muted);
  font-size: 0.8rem;
}
.reward-friend {
  overflow-wrap: anywhere;
}
.reward-row small {
  display: block;
  font-size: 0.75rem;
  color: var(--muted);
}
.reward-status {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 0.76rem;
  background: #ffffff0b;
}
.reward-status::before {
  content: '';
  display: inline-block;
  vertical-align: 0.12em;
  width: 6px;
  height: 6px;
  margin-right: 5px;
  border-radius: 50%;
  background: currentColor;
}
.reward-status.credited {
  background: #134039;
  color: #89f4dd;
}
.reward-status.pending {
  background: #46331c;
  color: #ffd590;
}
.reward-status.cancelled {
  background: #432138;
  color: #ffabc2;
}
@media (max-width: 780px) {
  .reward-head {
    display: none;
  }
  .reward-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
}

@media (min-width: 1101px) {
  .invite-panel {
    position: relative;
  }
  .cabinet-main .invite-panel > img {
    position: absolute;
    top: 0;
    right: 0;
    margin: 0;
    width: min(33%, 230px);
  }
  .invite-panel h2 {
    max-width: 64%;
  }
  .invite-panel > p {
    max-width: 58%;
  }
  .invite-panel .copy-field {
    margin-top: 20px;
  }
  .copy-field .button {
    min-height: 44px;
  }
  .cabinet-main .referral-statistics,
  .cabinet-main .friends-panel {
    padding: 28px;
  }
  .referral-statistics h2 {
    margin-bottom: 12px;
  }
  .referral-statistics .key-row {
    min-height: 69px;
    margin: 0;
  }
  .reward-table {
    padding-inline: 4px;
  }
  .reward-row {
    grid-template-columns:
      minmax(0, 2.4fr) minmax(100px, 0.77fr) minmax(140px, 1fr)
      minmax(64px, 0.55fr);
    min-height: 78px;
  }
  .reward-head {
    min-height: auto;
  }
  .reward-head span:last-child {
    text-align: end;
  }
}
@media (max-width: 780px) {
  .reward-row:not(.reward-head) {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
  }
  .reward-row time,
  .reward-row > b {
    justify-self: end;
  }
  .reward-friend {
    gap: 8px;
  }
  .reward-friend i {
    width: 30px;
    height: 30px;
  }
  .invite-panel > img {
    max-width: 30%;
  }
  .reward-row:has(.pending) > b {
    color: #ead9b6;
  }
}
</style>
