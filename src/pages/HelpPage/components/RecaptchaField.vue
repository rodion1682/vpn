<template>
  <i18n-t keypath="captcha_disclosure" tag="p" class="captcha-disclosure">
    <template #privacy>
      <a
        href="https://policies.google.com/privacy"
        target="_blank"
        rel="noopener"
        >{{ $t('captcha_google_privacy') }}</a
      >
    </template>
    <template #terms>
      <a
        href="https://policies.google.com/terms"
        target="_blank"
        rel="noopener"
        >{{ $t('captcha_google_terms') }}</a
      >
    </template>
  </i18n-t>
</template>

<style scoped>
.captcha-disclosure {
  color: var(--muted);
  font-size: 0.875rem;
}
.captcha-disclosure a {
  text-decoration: underline;
}
:global(.grecaptcha-badge) {
  visibility: hidden;
}
</style>
