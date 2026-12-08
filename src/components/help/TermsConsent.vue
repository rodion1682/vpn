<script setup>
import BaseCheckbox from '@/components/base/BaseCheckbox.vue'
import { usePagesStore } from '@/stores/pages'

defineProps({ invalid: Boolean, label: String })

const accepted = defineModel({ type: Boolean, default: false })

const pages = usePagesStore()

pages.load()
</script>
<template>
  <div class="terms-consent">
    <BaseCheckbox
      v-model="accepted"
      class="consent-label"
      name="terms_accepted"
      :required-message="$t('field_validation_consent')"
      required
      :error="invalid && !accepted ? $t('field_validation_consent') : undefined"
    >
      <span>{{ label || $t('consent_accept_terms') }}</span>
    </BaseCheckbox>
    <div v-if="pages.links.length" class="policy-links">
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
.terms-consent {
  display: grid;
  gap: 8px;
  --consent-gap: 10px;
  --consent-mark-size: 20px;
}
.terms-consent :deep(.consent-label) {
  display: grid;
  grid-template-columns: var(--consent-mark-size) minmax(0, 1fr);
  align-items: start;
  gap: var(--consent-gap);
  cursor: pointer;
}
.terms-consent :deep(.checkbox-mark) {
  order: -1;
  --selection-mark-size: var(--consent-mark-size);
}
.policy-links {
  display: flex;
  gap: 6px 12px;
  flex-wrap: wrap;
  padding-inline-start: calc(var(--consent-mark-size) + var(--consent-gap));
}
.terms-consent a {
  text-decoration: underline;
  font-size: 0.875rem;
}
</style>
