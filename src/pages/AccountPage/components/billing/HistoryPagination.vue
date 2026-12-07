<script setup>
import { useI18n } from 'vue-i18n'
import BaseButton from '@/components/base/BaseButton.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { ArrowLeftIcon, ArrowRightIcon } from '@/components/icons/index'

defineProps({
  totalPages: { type: Number, required: true },
  label: { type: String, required: true },
})

const page = defineModel({ type: Number, required: true })

const { t } = useI18n()
</script>
<template>
  <nav v-if="totalPages > 1" class="pager" :aria-label="label">
    <BaseButton
      :disabled="page <= 1"
      :aria-label="t('common_back')"
      @click="page--"
    >
      <SvgIcon :icon="ArrowLeftIcon" />
    </BaseButton>
    <span>{{
      t('common_count_of', { current: page, total: totalPages })
    }}</span>
    <BaseButton
      :disabled="page >= totalPages"
      :aria-label="t('common_next')"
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
