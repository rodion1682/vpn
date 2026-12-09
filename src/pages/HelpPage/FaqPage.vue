<script setup>
import { useSiteSettings } from '@/stores/siteSettings'
import { useFaqStore } from '@/stores/faq'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import FaqList from '@/components/help/FaqList.vue'

const site = useSiteSettings()
const { t, te } = useI18n()
const faq = useFaqStore()

const tabs = computed(() => [
  'all',
  ...new Set(faq.questions.map(row => row.category).filter(Boolean)),
])

const search = ref('')
const category = ref('all')

function categoryLabel(category) {
  const key = 'site_filters_' + category
  return te(key) ? t(key) : category
}
</script>
<template>
  <main class="public-page faq-page">
    <div class="shell">
      <header v-enter-view class="public-heading">
        <span class="eyebrow"><i></i>{{ t('footer_copy_faq_link') }}</span>
        <h1>{{ t('common_faq') }}</h1>
        <p>{{ t('site_faq_intro') }}</p>
      </header>
      <div v-enter-view v-if="faq.questions.length" class="faq-tools">
        <div class="filter-links">
          <BaseButton
            v-for="tab in tabs"
            :key="tab"
            variant="pill"
            :aria-pressed="category === tab"
            @click="category = tab"
            >{{ categoryLabel(tab) }}</BaseButton
          >
        </div>
        <BaseInput
          v-model="search"
          type="search"
          :aria-label="t('site_search_faq')"
          :placeholder="t('site_search_faq')"
        />
      </div>
      <div class="help-columns">
        <FaqList :category="category" :query="search" />
        <aside v-enter-view class="glass help-aside">
          <img src="/art/v2/contact.webp" width="100" height="100" alt="" />
          <h2>{{ t('site_missing_answer') }}</h2>
          <p>{{ t('site_faq_contact') }}</p>
          <BaseButton variant="primary" to="/contacts">{{
            t('site_contact')
          }}</BaseButton>
          <a v-if="site.supportEmail" :href="'mailto:' + site.supportEmail">{{
            site.supportEmail
          }}</a>
        </aside>
      </div>
    </div>
  </main>
</template>
<style scoped>
.faq-page {
  --page-art: url('/art/v2/faq.webp');
}
.faq-tools {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin: 32px 0;
}
@media (hover: hover) {
  .faq-tools :deep(.pill:enabled:hover) {
    border-color: #839dca;
    background: #243856;
  }
  .faq-tools :deep(.pill[aria-pressed='true']:enabled:hover) {
    border-color: #afc8ff;
    background: #d3e2ff;
  }
}
.faq-tools :deep(.pill:enabled:active) {
  border-color: #a4c4ff;
  box-shadow: inset 0 2px 6px #0005;
  filter: brightness(0.86);
}
.faq-tools .base-field {
  flex: 1 1 245px;
  max-width: 420px;
}
.help-columns {
  display: grid;
  grid-template-columns: minmax(0, 880fr) minmax(240px, 312fr);
  gap: clamp(20px, 2.5vw, 48px);
  align-items: start;
}
.help-aside {
  padding: 28px;
  display: grid;
  justify-items: start;
  gap: 16px;
}
.help-aside img {
  width: 64px;
}
.help-aside .button {
  width: 100%;
}
.help-aside a[href^='mailto'] {
  justify-self: center;
}
.help-aside h2 {
  font-size: 1.25rem;
}
.faq-tools {
  justify-content: space-between;
}
.help-columns :deep(summary) {
  min-height: 68px;
  padding-inline: 24px;
}
@media (min-width: 1000px) {
  .faq-page {
    padding-top: calc(var(--header-inset) + var(--header-height) + 72px);
  }
  .faq-page h1 {
    margin-top: 24px;
    margin-bottom: 16px;
  }
  .faq-page .public-heading {
    margin-bottom: 48px;
  }
  .faq-tools {
    margin-bottom: 32px;
  }
  .faq-tools :deep(input) {
    min-height: 54px;
  }
  .faq-page .public-heading p {
    max-width: 660px;
  }
}
@media (max-width: 760px) {
  .help-columns {
    grid-template-columns: 1fr;
  }
}
</style>
