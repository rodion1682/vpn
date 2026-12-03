<script setup>
import BasePagePanel from '@/components/base/BasePagePanel.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>
<template>
  <BasePagePanel :title="t('missing')">
    <BaseButton to="/">{{ t('home') }}</BaseButton>
  </BasePagePanel>
</template>
