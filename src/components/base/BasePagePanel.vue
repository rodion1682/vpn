<script setup>
defineProps({ title: { type: String, required: true } })
</script>
<template>
  <main class="inner">
    <section v-enter-view class="glass form-panel">
      <slot name="before-title" />
      <h1>{{ title }}</h1>
      <slot />
    </section>
  </main>
</template>
