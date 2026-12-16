<script setup>
import CabinetPageSkeleton from '@/pages/AccountPage/components/CabinetPageSkeleton.vue'
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'

defineProps({ cabinetPage: String })
</script>

<template>
  <div v-if="cabinetPage" class="cabinet-layout">
    <div class="cabinet-shell">
      <aside class="glass cabinet-side loading-sidebar" aria-hidden="true">
        <CabinetSkeleton layout="rows" :count="11" />
      </aside>
      <main class="cabinet-main">
        <div class="cabinet-title" aria-hidden="true">
          <i class="skeleton-line loading-title"></i>
          <i class="skeleton-line loading-subtitle"></i>
        </div>
        <CabinetPageSkeleton
          :page="cabinetPage === 'account' ? 'overview' : cabinetPage"
        />
      </main>
    </div>
  </div>
  <main v-else class="shell public-loading" role="status">
    <span class="sr-only">{{ $t('common_loading') }}</span>
    <div class="glass loading-panel">
      <CabinetSkeleton layout="hero" heading />
    </div>
  </main>
</template>

<style scoped>
.loading-sidebar {
  padding: 18px;
}
.loading-title,
.loading-subtitle {
  display: block;
  border-radius: 6px;
}
.loading-title {
  width: min(45%, 240px);
  height: 34px;
  margin-bottom: 10px;
}
.loading-subtitle {
  width: min(70%, 360px);
  height: 14px;
}
.public-loading {
  min-height: calc(100 * var(--layout-svh));
  padding-top: calc(var(--header-height) + var(--header-inset) + 32px);
}
.loading-panel {
  padding: clamp(20px, 4vw, 40px);
}
</style>
