<script setup>
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { useDisplay } from '@/composables/useDisplay'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CopyIcon, LinkIcon, TagIcon } from '@/components/icons'
import { ref } from 'vue'
import { useAccountResource } from '../composables/useAccountResource'
const rewardLabels = {
  pending: 'Ждёт первой покупки',
  credited: 'Начислен',
  cancelled: 'Отменён',
}
function displayDate(value) {
  return new Date(value).toLocaleDateString('ru', {
    day: 'numeric',
    month: 'long',
  })
}
const { t, money } = useDisplay(),
  copied = ref(''),
  codeInput = ref(null),
  linkInput = ref(null)
const { data, state, retry } = useAccountResource(() => '/referral')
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
  <BaseAsyncNotice
    v-if="state !== 'ready'"
    :state="state"
    @retry="retry"
  /><template v-else>
    <div class="account-grid">
      <section v-enter-view class="glass account-panel invite-panel">
        <img src="/art/v2/gift.webp" alt="" width="230" height="230" />
        <h2 v-if="data.reward_per_friend">
          {{ money(data.reward_per_friend) }} за каждого
          <em>приглашённого друга</em>
        </h2>
        <h2 v-else>{{ t('cab.invite') }}</h2>
        <p>
          Друг регистрируется по вашей ссылке или с кодом и оплачивает первую
          подписку. Бонус поступает на ваш баланс.
        </p>
        <div v-if="data.link" class="copy-field">
          <BaseInput
            ref="linkInput"
            :icon="LinkIcon"
            :label="t('cab.inviteLink')"
            :model-value="data.link"
            readonly
          />
          <BaseButton
            variant="primary"
            aria-label="Копировать ссылку"
            @click="copy('link')"
            ><SvgIcon :icon="CopyIcon" /><span>{{
              copied === 'link' ? t('copied') : 'Копировать'
            }}</span></BaseButton
          >
        </div>
        <div v-if="data.code" class="copy-field">
          <BaseInput
            ref="codeInput"
            :icon="TagIcon"
            label="Или код"
            :model-value="data.code"
            readonly
          />
          <BaseButton aria-label="Копировать код" @click="copy('code')"
            ><SvgIcon :icon="CopyIcon" /><span>{{
              copied === 'code' ? t('copied') : 'Копировать'
            }}</span></BaseButton
          >
        </div>
        <span v-if="copied" role="status" class="sr-only">{{
          t('copied')
        }}</span>
      </section>
      <section v-enter-view class="glass account-panel referral-statistics">
        <h2>Статистика</h2>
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
          /><small>{{
            label === 'bonus' ? 'Начислено всего' : t('cab.' + label)
          }}</small>
          <strong>{{ value }}</strong>
        </article>
        <p class="reward-explainer">
          Бонус начисляется после первой оплаты друга. Если оплату вернут, бонус
          отменится.
        </p>
      </section>
    </div>
    <section v-enter-view class="glass account-panel friends-panel">
      <h2>Друзья</h2>
      <p v-if="!data.rewards.length">{{ t('cab.noRewards') }}</p>
      <div v-if="data.rewards.length" class="reward-table">
        <div class="reward-row reward-head">
          <span>Друг</span><span>Зарегистрирован</span><span>Статус бонуса</span
          ><span>Бонус</span>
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
          ><time v-if="row.created_at" :datetime="row.created_at">{{
            displayDate(row.created_at)
          }}</time
          ><span v-else>—</span>
          <div>
            <span class="reward-status" :class="row.status">{{
              rewardLabels[row.status] || row.status
            }}</span><small v-if="row.credited_at">{{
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
    </section></template
  >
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
</style>
