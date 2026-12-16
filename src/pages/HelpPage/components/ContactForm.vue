<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import BaseForm from '@/components/base/BaseForm.vue'
import { computed, nextTick, onScopeDispose, reactive, ref } from 'vue'
import { api } from '@/services/apiClient'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseFormError from '@/components/base/BaseFormError.vue'
import TermsConsent from '@/components/help/TermsConsent.vue'
import RecaptchaField from './RecaptchaField.vue'
import { requestContactCaptcha } from '../utils/contactCaptcha'
import { useI18n } from 'vue-i18n'

const props = defineProps({ siteKey: String, supportEmail: String })

const controller = new AbortController()
onScopeDispose(() => controller.abort())

const messageLimit = 5000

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
const captchaFailure = ref('')
const busy = ref(false)
const notice = ref('')
const invalid = ref([])

const captchaKey = computed(() => props.siteKey?.trim() || '')
const captchaMisconfigured = computed(
  () =>
    Boolean(captchaKey.value) && !/^[A-Za-z0-9_-]{40}$/.test(captchaKey.value),
)

async function anotherMessage() {
  sentTo.value = ''
  ticket.value = ''
  await nextTick()
  heading.value?.focus()
}

async function showConfirmation(email, response) {
  sentTo.value = email
  ticket.value = response?.ticket_number ?? response?.ticket_id ?? ''
  Object.assign(form, emptyForm)
  await nextTick()
  successHeading.value?.focus()
}

function contactPayload() {
  return {
    name: [form.first_name, form.last_name].join(' '),
    email: form.email,
    topic: form.subject || null,
    message: form.message,
    consent: form.terms_accepted,
  }
}

async function submit() {
  if (busy.value || captchaMisconfigured.value || !form.terms_accepted) return

  const body = contactPayload()
  const key = captchaKey.value
  busy.value = true
  notice.value = ''
  invalid.value = []
  captchaFailure.value = ''
  try {
    if (key) {
      try {
        body.recaptcha_token = await requestContactCaptcha(key)
      } catch {
        if (!controller.signal.aborted)
          captchaFailure.value = 'captcha_load_failed'
        return
      }
    }
    if (controller.signal.aborted || key !== captchaKey.value) return

    const response = await api('/contact-us', {
      method: 'POST',
      body,
      signal: controller.signal,
    })
    if (controller.signal.aborted) return
    if (response?.sent !== true) throw new Error('Invalid contact response')

    await showConfirmation(body.email, response)
  } catch (error) {
    if (controller.signal.aborted) return

    const fields = error.fields || []
    if (fields.includes('recaptcha_token'))
      captchaFailure.value = 'captcha_rejected'
    invalid.value = fields.filter(field => field !== 'recaptcha_token')
    if (!captchaFailure.value || invalid.value.length) {
      notice.value =
        error.status === 422
          ? 'contact_form_validation'
          : 'contact_form_send_failed'
    }
  } finally {
    busy.value = false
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
        :aria-invalid="invalid.includes('name')"
      />
      <BaseInput
        v-model.trim="form.last_name"
        :label="t('payer_last_name')"
        autocomplete="family-name"
        required
        maxlength="64"
        :aria-invalid="invalid.includes('name')"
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
      maxlength="255"
      :aria-invalid="invalid.includes('topic')"
    />
    <BaseInput
      id="contact-message"
      v-model.trim="form.message"
      :label="t('site_message')"
      multiline
      aria-describedby="contact-length"
      rows="5"
      required
      :maxlength="messageLimit"
      :aria-invalid="invalid.includes('message')"
    >
      <template #label-action>
        <small id="contact-length"
          >{{ form.message.length }} / {{ messageLimit }}</small
        >
      </template>
    </BaseInput>
    <TermsConsent
      v-model="form.terms_accepted"
      :invalid="invalid.includes('consent')"
    />
    <RecaptchaField v-if="captchaKey && !captchaMisconfigured" />
    <BaseNotice
      v-if="captchaMisconfigured || captchaFailure"
      tone="error"
      :title="
        t(captchaMisconfigured ? 'contact_form_unavailable' : captchaFailure)
      "
      :message="
        captchaMisconfigured ? t('captcha_configuration_error') : undefined
      "
    />
    <BaseButton
      variant="primary"
      type="submit"
      :disabled="busy || captchaMisconfigured"
      >{{
        busy ? t('contact_form_sending') : t('contact_form_send')
      }}</BaseButton
    >

    <a
      v-if="(captchaMisconfigured || captchaFailure) && !notice && supportEmail"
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
