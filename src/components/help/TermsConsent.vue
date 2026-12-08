<script setup>
import BaseCheckbox from '@/components/base/BaseCheckbox.vue'
import { usePagesStore } from '@/stores/pages'

defineProps({ invalid: Boolean })

const accepted = defineModel({ type: Boolean, default: false })

const pages = usePagesStore()

pages.load()
</script>
<template>
  <div class="terms-consent">
    <BaseCheckbox
      v-model="accepted"
      name="terms_accepted"
      :required-message="$t('field_validation_consent')"
      required
      :error="invalid && !accepted ? $t('field_validation_consent') : undefined"
      >{{ $t('consent_accept_terms') }}</BaseCheckbox
    >
    <div v-if="pages.links.length">
      <a
        v-for="page in pages.links"
        :key="page.href"
        :href="page.href"
        target="_blank"
        rel="noopener"
        >{{ page.titleKey ? $t(page.titleKey) : page.title }}</a
      >
    </div>
  </div>
</template>
<style scoped>
.terms-consent label {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 12px;
}
.terms-consent :deep(.checkbox-mark) {
  order: -1;
}
.terms-consent div {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}
.terms-consent a {
  text-decoration: underline;
  font-size: 0.875rem;
}
</style>
