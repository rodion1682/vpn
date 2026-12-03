<script setup>
defineProps({ parts: Array })
</script>
<template>
  <template v-for="(part, index) in parts" :key="index">
    <a v-if="part.href" :href="part.href">{{ part.text }}</a>
    <template v-else>{{ part.text }}</template>
  </template>
</template>
