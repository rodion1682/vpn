<script setup>
defineProps({ status: String })
</script>

<template>
  <span class="deposit-status" :data-status="status">
    <slot />
  </span>
</template>

<style scoped>
.deposit-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 20px;
  background: #ffffff0b;
  color: #a4b1ce;
  font-size: 0.75rem;
  line-height: 1.4;
}
.deposit-status::before {
  content: '';
  flex: 0 0 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.deposit-status[data-status='pending'] {
  color: #a9bfff;
  background: #151f40;
}
.deposit-status[data-status='paid'] {
  color: #55e4d6;
  background: #0c303a;
}
.deposit-status[data-status='failed'] {
  color: #ff829f;
  background: #331c31;
}
</style>
