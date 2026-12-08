<script setup>
import { storeToRefs } from 'pinia'
import { ref, watch } from 'vue'
import ProfileFormError from './ProfileFormError.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/accountOverview'

const props = defineProps({
  busy: Boolean,
  save: { type: Function, required: true },
  feedback: String,
  fields: { type: Array, default: () => [] },
})

const nativeInvalid = ref(false)

const { t, locale } = useDisplay()
const { user } = storeToRefs(useAccountStore())
const firstName = ref('')
const lastName = ref('')

watch(user, fillNameFields, { immediate: true })

function fillNameFields(profile) {
  if (!profile) return
  const [given, ...rest] = (profile.name || '').trim().split(/\s+/)
  firstName.value = profile.first_name ?? given
  lastName.value = profile.last_name ?? rest.join(' ')
}

function submit() {
  nativeInvalid.value = false
  return props.save('profile', {
    name: [firstName.value, lastName.value].join(' '),
    first_name: firstName.value,
    last_name: lastName.value,
    locale: user.value?.locale ?? locale.value,
  })
}
</script>
<template>
  <form
    v-enter-view
    class="glass account-panel"
    @invalid.capture="nativeInvalid = true"
    @submit.prevent="submit"
  >
    <h2 class="personal-heading">
      <img src="/art/v2/person-icon.webp" width="48" height="48" alt="" />{{
        t('account_personal')
      }}
    </h2>
    <ProfileFormError
      id="profile-personal-feedback"
      :feedback="feedback"
      :native-invalid="nativeInvalid"
    />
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
        :label="t('payer_first_name')"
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
        :label="t('payer_last_name')"
        autocomplete="family-name"
        :maxlength="Math.max(0, 63 - firstName.length)"
      />
    </div>
    <BaseButton type="submit" variant="primary" :disabled="busy">{{
      t('common_save')
    }}</BaseButton>
    <p v-if="!nativeInvalid && feedback === 'account_saved'" role="status">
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
  gap: 12px;
  min-height: 36px;
}
.personal-heading img {
  width: 44px;
  height: 36px;
  object-fit: cover;
}
</style>
