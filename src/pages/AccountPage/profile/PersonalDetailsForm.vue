<script setup>
import { ref } from 'vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import { watch } from 'vue'
import { useAccountStore } from '@/stores/account/overview'

const props = defineProps({
  busy: Boolean,
  save: { type: Function, required: true },
  feedback: String,
  fields: { type: Array, default: () => [] },
})
const { t } = useDisplay()
const account = useAccountStore()
const firstName = ref('')
const lastName = ref('')

watch(
  () => account.user,
  user => {
    if (user) {
      const [given, ...rest] = (user.name || '').trim().split(/\s+/)
      firstName.value = user.first_name ?? given
      lastName.value = user.last_name ?? rest.join(' ')
    }
  },
  { immediate: true },
)

function submit() {
  return props.save('profile', {
    name: [firstName.value, lastName.value].join(' '),
    first_name: firstName.value,
    last_name: lastName.value,
    locale: 'ru',
  })
}
</script>
<template>
  <form v-enter-view class="glass account-panel" @submit.prevent="submit">
    <h2 class="personal-heading">
      <img src="/art/v2/person-icon.webp" width="48" height="48" alt="" />{{
        t('cab.personal')
      }}
    </h2>
    <div class="profile-names">
      <BaseInput
        v-model.trim="firstName"
        :aria-describedby="
          fields.includes('first_name') || fields.includes('name')
            ? 'profile-personal-feedback'
            : undefined
        "
        :aria-invalid="fields.includes('first_name') || fields.includes('name')"
        required
        :label="t('payer.first_name')"
        autocomplete="given-name"
        :maxlength="Math.max(0, 63 - lastName.length)"
      />
      <BaseInput
        v-model.trim="lastName"
        :aria-describedby="
          fields.includes('last_name') || fields.includes('name')
            ? 'profile-personal-feedback'
            : undefined
        "
        :aria-invalid="fields.includes('last_name') || fields.includes('name')"
        required
        :label="t('payer.last_name')"
        autocomplete="family-name"
        :maxlength="Math.max(0, 63 - firstName.length)"
      />
    </div>
    <BaseButton type="submit" variant="primary" :disabled="busy">{{
      t('save')
    }}</BaseButton>
    <p v-if="feedback" id="profile-personal-feedback" role="status">
      {{ t(feedback) }}
    </p>
  </form>
</template>
<style scoped>
.profile-names {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
@media (max-width: 500px) {
  .profile-names {
    grid-template-columns: minmax(0, 1fr);
  }
}
.personal-heading {
  display: flex;
  align-items: center;
  gap: 10px;
}
</style>
