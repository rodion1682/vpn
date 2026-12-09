<script setup>
import GuideSection from './GuideSection.vue'

const actions = ['register', 'fund', 'configure', 'pay']
</script>

<template>
  <GuideSection section="buy" :step="1">
    <ol v-enter-view class="guide-grid purchase-steps">
      <li v-for="(action, index) in actions" :key="action" class="glass">
        <img
          :src="'/art/v2/guide-' + action + '.webp'"
          width="84"
          height="84"
          alt=""
        />
        <b aria-hidden="true">{{ index + 1 }}</b>
        <h3>{{ $t('guide_' + action + '_title') }}</h3>
        <p>{{ $t('guide_' + action + '_body') }}</p>
      </li>
    </ol>
  </GuideSection>
</template>
