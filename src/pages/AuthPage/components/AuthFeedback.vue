<script setup>
defineProps({ message: String })
</script>
<template>
  <p v-if="message" id="auth-feedback" class="notice" role="status">
    {{ $t(message) }}
  </p>
</template>
