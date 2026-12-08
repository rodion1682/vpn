<script setup>
defineProps({
  layout: { type: String, default: 'summary' },
  count: { type: Number, default: 3 },
  columns: { type: Number, default: 1 },
  heading: Boolean,
  action: Boolean,
})

const barHeights = [32, 54, 42, 74, 58, 89, 49, 64, 37, 67, 45, 54]
</script>

<template>
  <div
    class="cabinet-skeleton"
    :class="'skeleton-' + layout"
    aria-hidden="true"
  >
    <i v-if="heading" class="skeleton-line title"></i>

    <div v-if="layout === 'action-row'" class="action-row">
      <div class="lines">
        <i class="skeleton-line title"></i>
        <i class="skeleton-line"></i>
      </div>
      <i class="skeleton-line action"></i>
    </div>

    <div v-else-if="layout === 'rows'" class="rows">
      <div v-for="row in count" :key="row" class="row">
        <i class="skeleton-line thumbnail"></i>
        <div class="lines">
          <i class="skeleton-line"></i>
          <i class="skeleton-line short"></i>
        </div>
        <i class="skeleton-line trailing"></i>
      </div>
    </div>

    <div
      v-else-if="layout === 'fields' || layout === 'options'"
      class="columns"
      :style="{ '--skeleton-columns': columns }"
    >
      <div v-for="item in count" :key="item" class="field">
        <i v-if="layout === 'fields'" class="skeleton-line short"></i>
        <i class="skeleton-line field-control"></i>
      </div>
    </div>

    <div v-else-if="layout === 'chart'" class="chart">
      <i
        v-for="(height, index) in barHeights"
        :key="index"
        class="skeleton-line bar"
        :style="{ height: height + '%' }"
      ></i>
    </div>

    <div
      v-else-if="['connection', 'usage', 'hero'].includes(layout)"
      class="feature"
    >
      <i class="skeleton-line feature-art"></i>
      <div class="lines">
        <i class="skeleton-line headline"></i>
        <i class="skeleton-line"></i>
        <i class="skeleton-line short"></i>
        <i v-if="layout !== 'hero'" class="skeleton-line field-control"></i>
        <i v-else class="skeleton-line progress"></i>
      </div>
    </div>

    <div v-else class="lines">
      <i class="skeleton-line headline"></i>
      <i class="skeleton-line"></i>
      <i class="skeleton-line short"></i>
    </div>

    <i v-if="action" class="skeleton-line action"></i>
  </div>
</template>

<style scoped>
.cabinet-skeleton {
  display: grid;
  align-content: start;
  gap: 16px;
  min-width: 0;
  --skeleton-fill: #243650;
}
.skeleton-line {
  display: block;
  width: 100%;
  height: 12px;
}
.title {
  width: min(45%, 180px);
  height: 18px;
}
.headline {
  width: min(80%, 280px);
  height: 30px;
}
.lines,
.field {
  display: grid;
  gap: 9px;
  min-width: 0;
}
.lines > i:not(.headline, .field-control, .progress) {
  max-width: 78%;
}
.lines .short,
.short {
  width: 45%;
}
.action-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) min(34%, 180px);
  align-items: center;
  gap: 12px;
}
.action-row .action {
  width: 100%;
}
.progress {
  height: 8px;
  margin-top: 6px;
}
.action {
  width: min(50%, 180px);
  height: 48px;
  border-radius: 14px;
}
.row {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) min(23%, 96px);
  align-items: center;
  gap: 12px;
  min-height: var(--skeleton-row-height, 64px);
  border-bottom: 1px solid var(--line);
}
.row:last-child {
  border-bottom: 0;
}
.thumbnail {
  height: 40px;
  border-radius: 12px;
}
.trailing {
  height: 14px;
}
.columns {
  display: grid;
  grid-template-columns: repeat(var(--skeleton-columns), minmax(0, 1fr));
  gap: 10px;
}
.field-control {
  height: 52px;
  border-radius: 14px;
}
.skeleton-options .field-control {
  height: var(--skeleton-option-height, 64px);
}
.chart {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  align-items: end;
  gap: clamp(4px, 1vw, 14px);
  height: clamp(160px, 20vw, 210px);
  padding: 6px 0;
  border-bottom: 1px solid var(--line);
}
.bar {
  border-radius: 6px 6px 0 0;
}
.feature {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  align-items: center;
  gap: clamp(12px, 2vw, 24px);
}
.feature-art {
  aspect-ratio: 1;
  height: auto;
  border-radius: 18px;
}
.skeleton-hero .feature {
  grid-template-columns: minmax(0, 3fr) minmax(0, 1fr);
}
.skeleton-hero .feature-art {
  order: 1;
  max-width: 152px;
  justify-self: end;
}
.skeleton-usage .feature-art {
  width: 100%;
  border-radius: 50%;
  border: clamp(10px, 2vw, 20px) solid var(--skeleton-fill);
  background: transparent;
}
@media (max-width: 550px) {
  .columns {
    grid-template-columns: repeat(
      min(var(--skeleton-columns), 2),
      minmax(0, 1fr)
    );
  }
  .skeleton-connection .feature {
    grid-template-columns: 1fr;
  }
  .skeleton-connection .feature-art {
    width: min(70%, 200px);
    justify-self: center;
  }
}
</style>
