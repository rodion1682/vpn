<script setup>
import { useI18n } from 'vue-i18n'
import BaseButton from './BaseButton.vue'
import SvgIcon from '../icons/SvgIcon.vue'
import { ArrowLeftIcon, ArrowRightIcon } from '../icons/index.js'

defineProps({
  totalPages: { type: Number, required: true },
  label: { type: String, required: true },
})

const page = defineModel({ type: Number, required: true })

const { t } = useI18n()
</script>
<template>
  <nav v-if="totalPages > 1" class="pager" :aria-label="label">
    <BaseButton :disabled="page <= 1" :aria-label="t('back')" @click="page--">
      <SvgIcon :icon="ArrowLeftIcon" />
    </BaseButton>
    <span>{{ t('countOf', { current: page, total: totalPages }) }}</span>
    <BaseButton
      :disabled="page >= totalPages"
      :aria-label="t('next')"
      @click="page++"
    >
      <SvgIcon :icon="ArrowRightIcon" />
    </BaseButton>
  </nav>
</template>
<style scoped>
.pager {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin-top: 12px;
}
</style>
