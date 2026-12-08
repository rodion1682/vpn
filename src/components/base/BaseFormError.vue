<script setup>
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { WarningIcon } from '@/components/icons'

defineProps({ title: String, message: String })
</script>

<template>
  <div class="form-error" role="alert">
    <span class="form-error-icon"><SvgIcon :icon="WarningIcon" /></span>
    <div>
      <strong>{{ title || $t('form_error_check_fields') }}</strong>
      <p>{{ message || $t('form_error_try_again') }}</p>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.form-error {
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 1fr);
  align-items: center;
  gap: 16px;
  padding: 14px clamp(14px, 2vw, 20px);
  border: 1px solid #78374e;
  border-radius: 20px;
  background: #1d1425;
  color: #f3eff7;
  text-align: start;
  overflow-wrap: anywhere;
}
.form-error-icon {
  display: grid;
  place-items: center;
  width: 2.5rem;
  aspect-ratio: 1;
  border-radius: 12px;
  background: #ffffff10;
  color: #ff6684;
  font-size: 1.15rem;
}
.form-error strong {
  font-weight: 650;
}
.form-error p {
  margin: 3px 0 0;
  color: #c4bdcf;
}
</style>
