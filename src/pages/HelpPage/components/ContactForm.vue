<script setup>
import { nextTick, reactive, ref } from 'vue'
import { api } from '@/api/client'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import TermsConsent from '@/components/help/TermsConsent.vue'
import RecaptchaField from './RecaptchaField.vue'
const sentTo = ref('')
const ticket = ref('')
const heading = ref(null)
const successHeading = ref(null)
async function anotherMessage() {
  sentTo.value = ''
  ticket.value = ''
  await nextTick()
  heading.value?.focus()
}
defineProps({ siteKey: String, supportEmail: String })
const empty = {
  first_name: '',
  last_name: '',
  email: '',
  subject: '',
  message: '',
  terms_accepted: false,
}
const form = reactive({ ...empty }),
  token = ref(''),
  captcha = ref(null),
  busy = ref(false),
  notice = ref(''),
  invalid = ref([])
async function submit() {
  if (!token.value || !form.terms_accepted || busy.value) return
  busy.value = true
  notice.value = ''
  invalid.value = []
  try {
    const response = await api('/contact-us', {
      method: 'POST',
      body: { ...form, recaptcha_token: token.value },
    })
    sentTo.value = form.email
    ticket.value = response?.ticket_number ?? response?.ticket_id ?? ''
    Object.assign(form, empty)
    token.value = ''
    await nextTick()
    successHeading.value?.focus()
  } catch (error) {
    invalid.value = error.fields || []
    notice.value =
      error.status === 422
        ? 'Проверьте выделенные поля и пройдите проверку ещё раз.'
        : 'Не удалось отправить сообщение. Попробуйте позже или напишите на почту.'
  } finally {
    busy.value = false
    captcha.value?.reset()
  }
}
</script>
<template>
  <div v-if="sentTo" class="contact-sent">
    <img src="/art/v2/contact.webp" width="92" height="92" alt="" />
    <span class="eyebrow"><i></i>Сообщение отправлено</span>
    <h2 tabindex="-1" ref="successHeading">
      Спасибо, мы получили ваше сообщение
    </h2>
    <p>
      Ответ придёт на <b>{{ sentTo }}</b>.<template v-if="ticket">
        Номер обращения — {{ ticket }}.</template
      >
    </p>
    <div>
      <BaseButton variant="primary" to="/">На главную</BaseButton
      ><BaseButton @click="anotherMessage">Отправить ещё одно</BaseButton>
    </div>
  </div>
  <form v-else @submit.prevent="submit">
    <h2 ref="heading" tabindex="-1">Напишите нам</h2>
    <div v-if="notice" role="alert" class="contact-error">
      <strong>Не удалось отправить сообщение</strong>
      <p>{{ notice }}</p>
      <a v-if="supportEmail" :href="'mailto:' + supportEmail">{{
        supportEmail
      }}</a>
    </div>
    <div class="names">
      <BaseInput
        v-model.trim="form.first_name"
        label="Имя"
        autocomplete="given-name"
        required
        maxlength="64"
        :aria-invalid="invalid.includes('first_name')"
      /><BaseInput
        v-model.trim="form.last_name"
        label="Фамилия"
        autocomplete="family-name"
        required
        maxlength="64"
        :aria-invalid="invalid.includes('last_name')"
      />
    </div>
    <BaseInput
      v-model.trim="form.email"
      type="email"
      label="Электронная почта"
      placeholder="name@example.com"
      :error="
        invalid.includes('email')
          ? 'Проверьте адрес электронной почты.'
          : undefined
      "
      autocomplete="email"
      maxlength="255"
      required
      :aria-invalid="invalid.includes('email')"
    />
    <BaseInput
      v-model.trim="form.subject"
      label="Тема"
      maxlength="180"
      required
      :aria-invalid="invalid.includes('subject')"
    />
    <div>
      <div class="message-label">
        <label for="contact-message">Сообщение</label
        ><small id="contact-length">{{ form.message.length }} / 2000</small>
      </div>
      <textarea
        id="contact-message"
        aria-describedby="contact-length"
        v-model.trim="form.message"
        rows="5"
        required
        maxlength="2000"
        :aria-invalid="invalid.includes('message')"
      ></textarea>
    </div>
    <TermsConsent v-model="form.terms_accepted" /><RecaptchaField
      v-if="siteKey"
      ref="captcha"
      v-model="token"
      :site-key="siteKey"
    />
    <p v-else class="notice">Отправка через форму временно недоступна.</p>
    <BaseButton
      variant="primary"
      type="submit"
      :disabled="busy || !token || !form.terms_accepted"
      >{{ busy ? 'Отправляем…' : 'Отправить сообщение' }}</BaseButton
    >

    <a
      v-if="!siteKey && !notice && supportEmail"
      :href="'mailto:' + supportEmail"
      >{{ supportEmail }}</a
    >
  </form>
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
.contact-error {
  padding: 16px;
  border-radius: 14px;
  border: 1px solid #954465;
  background: #39203588;
}
.contact-error p {
  margin-block: 4px;
}
.message-label {
  display: flex;
  justify-content: space-between;
}
.message-label small {
  color: var(--muted);
}
textarea[aria-invalid='true'] {
  border-color: #ff688e;
}
form,
.names {
  display: grid;
  gap: 14px;
}
.names {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
textarea {
  display: block;
  width: 100%;
  margin-top: 8px;
  resize: vertical;
  background: var(--field-fill, #0c1525);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 12px;
  font: inherit;
}
@media (max-width: 480px) {
  .names {
    grid-template-columns: 1fr;
  }
}
</style>
