<script setup>
import BaseButton from '@/components/base/BaseButton.vue'
</script>

<template>
  <div v-enter-view class="glass guide-end">
    <img src="/art/v2/guide-pay.webp" width="150" height="150" alt="" />
    <div>
      <h2>{{ $t('site_ready') }}</h2>
      <p>{{ $t('guide_page_buy_help') }}</p>
    </div>
    <BaseButton to="/account/buy" variant="primary"
      >{{ $t('site_buy') }} →</BaseButton
    >
  </div>
</template>
