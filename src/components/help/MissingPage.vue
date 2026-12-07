<script setup>
import BasePagePanel from '@/components/base/BasePagePanel.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>
<template>
  <BasePagePanel :title="t('common_missing')">
    <BaseButton to="/">{{ t('common_home') }}</BaseButton>
  </BasePagePanel>
</template>
