<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import BaseForm from '@/components/base/BaseForm.vue'
import { computed, nextTick, reactive, ref } from 'vue'
import { api } from '@/services/apiClient'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseFieldFeedback from '@/components/base/BaseFieldFeedback.vue'
import BaseFormError from '@/components/base/BaseFormError.vue'
import TermsConsent from '@/components/help/TermsConsent.vue'
import RecaptchaField from './RecaptchaField.vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({ siteKey: String, supportEmail: String })

const { t } = useI18n()

const emptyForm = {
  first_name: '',
  last_name: '',
  email: '',
  subject: '',
  message: '',
  terms_accepted: false,
}
const form = reactive({ ...emptyForm })
const sentTo = ref('')
const ticket = ref('')
const heading = ref(null)
const successHeading = ref(null)
const token = ref('')
const captchaRequired = ref(false)
const captchaState = ref('loading')
const captcha = ref(null)
const busy = ref(false)
const notice = ref('')
const invalid = ref([])

const captchaKey = computed(() => props.siteKey?.trim() || '')
const validCaptchaKey = computed(() =>
  /^[A-Za-z0-9_-]{40}$/.test(captchaKey.value),
)
const captchaUnavailable = computed(
  () =>
    !validCaptchaKey.value || ['loading', 'error'].includes(captchaState.value),
)

async function anotherMessage() {
  sentTo.value = ''
  ticket.value = ''
  await nextTick()
  heading.value?.focus()
}

async function showConfirmation(response) {
  sentTo.value = form.email
  ticket.value = response?.ticket_number ?? response?.ticket_id ?? ''
  Object.assign(form, emptyForm)
  token.value = ''
  await nextTick()
  successHeading.value?.focus()
}

async function submit() {
  if (busy.value || captchaUnavailable.value) return
  captchaRequired.value = !token.value
  if (captchaRequired.value || !form.terms_accepted) return
  busy.value = true
  notice.value = ''
  invalid.value = []
  let captchaRejected = false
  try {
    const response = await api('/contact-us', {
      method: 'POST',
      body: { ...form, recaptcha_token: token.value },
    })
    await showConfirmation(response)
  } catch (error) {
    const fields = error.fields || []
    captchaRejected = fields.includes('recaptcha_token')
    invalid.value = fields.filter(field => field !== 'recaptcha_token')
    if (!captchaRejected || invalid.value.length) {
      notice.value =
        error.status === 422
          ? 'contact_form_validation'
          : 'contact_form_send_failed'
    }
  } finally {
    busy.value = false
    captcha.value?.reset(captchaRejected ? 'rejected' : 'ready')
  }
}
</script>
<template>
  <div v-if="sentTo" class="contact-sent">
    <img src="/art/v2/contact.webp" width="92" height="92" alt="" />
    <span class="eyebrow"><i></i>{{ t('contact_form_sent') }}</span>
    <h2 tabindex="-1" ref="successHeading">
      {{ t('contact_form_thanks') }}
    </h2>
    <p>
      {{ t('contact_form_reply_to') }} <b>{{ sentTo }}</b>.<template
        v-if="ticket"
      >
        {{ t('contact_form_ticket_number') }} {{ ticket }}.</template
      >
    </p>
    <div>
      <BaseButton variant="primary" to="/">{{ t('common_home') }}</BaseButton>
      <BaseButton @click="anotherMessage">{{
        t('contact_form_send_another')
      }}</BaseButton>
    </div>
  </div>
  <BaseForm v-else @submit="submit">
    <h2 ref="heading" tabindex="-1">{{ t('site_write') }}</h2>
    <BaseFormError
      v-if="notice"
      :title="
        notice === 'contact_form_send_failed'
          ? t('contact_form_failure_heading')
          : undefined
      "
      :message="t(notice)"
    >
      <a v-if="supportEmail" :href="'mailto:' + supportEmail">{{
        supportEmail
      }}</a>
    </BaseFormError>
    <div class="names">
      <BaseInput
        v-model.trim="form.first_name"
        :label="t('payer_first_name')"
        autocomplete="given-name"
        required
        maxlength="64"
        :aria-invalid="invalid.includes('first_name')"
      />
      <BaseInput
        v-model.trim="form.last_name"
        :label="t('payer_last_name')"
        autocomplete="family-name"
        required
        maxlength="64"
        :aria-invalid="invalid.includes('last_name')"
      />
    </div>
    <BaseInput
      v-model.trim="form.email"
      type="email"
      :label="t('common_email')"
      :placeholder="t('auth_form_example_email')"
      :error="
        invalid.includes('email') ? t('contact_form_invalid_email') : undefined
      "
      autocomplete="email"
      maxlength="255"
      required
      :aria-invalid="invalid.includes('email')"
    />
    <BaseInput
      v-model.trim="form.subject"
      :label="t('site_subject')"
      maxlength="180"
      required
      :aria-invalid="invalid.includes('subject')"
    />
    <BaseInput
      id="contact-message"
      v-model.trim="form.message"
      :label="t('site_message')"
      multiline
      aria-describedby="contact-length"
      rows="5"
      required
      maxlength="2000"
      :aria-invalid="invalid.includes('message')"
    >
      <template #label-action>
        <small id="contact-length">{{ form.message.length }} / 2000</small>
      </template>
    </BaseInput>
    <TermsConsent
      v-model="form.terms_accepted"
      :invalid="invalid.includes('terms_accepted')"
    />
    <RecaptchaField
      v-if="validCaptchaKey"
      :key="captchaKey"
      ref="captcha"
      v-model="token"
      v-model:state="captchaState"
      :site-key="captchaKey"
    />
    <BaseNotice
      v-else
      tone="error"
      :title="t('contact_form_unavailable')"
      :message="captchaKey ? t('captcha_configuration_error') : undefined"
    />
    <BaseFieldFeedback
      v-if="
        validCaptchaKey && captchaState === 'ready' && !token && captchaRequired
      "
      error
      role="alert"
    >
      {{ t('field_validation_captcha') }}
    </BaseFieldFeedback>
    <BaseButton
      variant="primary"
      type="submit"
      :disabled="busy || captchaUnavailable"
      >{{
        busy ? t('contact_form_sending') : t('contact_form_send')
      }}</BaseButton
    >

    <a
      v-if="
        (!validCaptchaKey || captchaState === 'error') &&
        !notice &&
        supportEmail
      "
      :href="'mailto:' + supportEmail"
      >{{ supportEmail }}</a
    >
  </BaseForm>
</template>
<style scoped>
h2 {
  font-size: clamp(1.35rem, 2vw, 1.55rem);
}
.contact-sent {
  min-height: 420px;
  display: grid;
  align-content: center;
  justify-items: center;
  text-align: center;
  gap: 18px;
}
.contact-sent h2 {
  max-width: 22ch;
  font-size: clamp(1.6rem, 2.4vw, 2.4rem);
  line-height: 1.1;
}
.contact-sent p {
  overflow-wrap: anywhere;
}
.contact-sent > div {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
}
#contact-length {
  color: var(--muted);
}
form,
.names {
  display: grid;
  gap: 14px;
}
.names {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
}
@media (max-width: 480px) {
  .names {
    grid-template-columns: 1fr;
  }
}
</style>
