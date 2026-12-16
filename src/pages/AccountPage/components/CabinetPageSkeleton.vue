<script setup>
import CabinetSkeleton from './CabinetSkeleton.vue'

defineProps({ page: { type: String, required: true } })

const summary = { layout: 'summary', action: true }
const hero = { layout: 'hero', action: true }
const table = { layout: 'rows', count: 4 }
const review = { layout: 'rows', count: 2, action: true }
const layouts = {
  buy: [
    {
      grid: 'account-grid',
      panels: [{ layout: 'options', count: 5, columns: 5 }, review],
    },
    { panels: [table] },
  ],
  checkout: [{ grid: 'account-grid', panels: [table, summary] }],
  'top-ups': [
    { grid: 'account-grid', panels: [hero, summary] },
    { panels: [table] },
  ],
  more: [{ panels: [summary, table] }],
  overview: [
    { grid: 'account-grid', panels: [hero, summary] },
    { grid: 'skeleton-tiles', panels: Array(4).fill({ layout: 'summary' }) },
  ],
  profile: [
    {
      grid: 'skeleton-profile',
      panels: [
        { layout: 'fields', count: 2, columns: 2, action: true },
        summary,
        { layout: 'fields', count: 3, action: true },
        { layout: 'fields', count: 3, action: true },
      ],
    },
    { panels: [{ layout: 'action-row' }] },
  ],
  referrals: [
    {
      grid: 'account-grid',
      panels: [
        { layout: 'fields', count: 2 },
        { layout: 'rows', count: 3 },
      ],
    },
    { panels: [table] },
  ],
  connect: [
    { grid: 'account-grid', panels: [{ layout: 'connection' }, summary] },
    { panels: [{ layout: 'rows', count: 2 }] },
  ],
  countries: [{ grid: 'account-grid', panels: [table, review] }],
  devices: [
    { grid: 'account-grid', panels: [hero, summary] },
    { panels: [table] },
  ],
  traffic: [
    { grid: 'account-grid', panels: [{ layout: 'usage' }, summary] },
    { panels: [{ layout: 'chart' }] },
  ],
  subscription: [
    {
      grid: 'account-grid',
      panels: [{ layout: 'options', count: 5, columns: 5 }, review],
    },
  ],
}
</script>

<template>
  <div class="cabinet-page-skeleton" role="status">
    <span class="sr-only">{{ $t('common_loading') }}</span>
    <div
      v-for="(group, index) in layouts[page] ?? layouts.overview"
      :key="index"
      class="skeleton-group"
      :class="group.grid"
    >
      <div
        v-for="(panel, position) in group.panels"
        :key="position"
        class="glass account-panel"
      >
        <CabinetSkeleton
          v-bind="panel"
          :heading="panel.layout !== 'action-row'"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.cabinet-page-skeleton {
  display: grid;
  gap: 24px;
}
.cabinet-page-skeleton .skeleton-group {
  margin: 0;
}
.skeleton-profile,
.skeleton-tiles {
  display: grid;
  gap: 24px;
}
.skeleton-profile {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.skeleton-tiles {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
@media (max-width: 980px) {
  .skeleton-profile {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 820px) {
  .cabinet-page-skeleton,
  .skeleton-profile,
  .skeleton-tiles {
    gap: 16px;
  }
  .skeleton-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
