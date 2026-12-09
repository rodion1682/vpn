<script setup>
defineProps({
  section: { type: String, required: true },
  step: { type: Number, required: true },
})
</script>

<template>
  <section :id="'guide-' + section" class="guide-section" tabindex="-1">
    <header v-enter-view class="public-heading">
      <span class="guide-step-label"
        >{{ $t('guide_page_step') }}{{ step }}</span
      >
      <h2>{{ $t('guide_' + section + '_title') }}</h2>
      <p>{{ $t('guide_' + section + '_intro') }}</p>
    </header>
    <slot />
  </section>
</template>
