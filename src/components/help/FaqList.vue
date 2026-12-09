<script setup>
import { useFaqStore } from '@/stores/faq'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import { computed } from 'vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { ChevronDownIcon } from '@/components/icons/index.js'

const props = defineProps({
  compact: Boolean,
  query: { type: String, default: '' },
  category: { type: String, default: 'all' },
})

const faq = useFaqStore()

faq.load()

const filtered = computed(() => {
  const category = props.category
  const query = props.query.trim().toLowerCase()
  const matches = faq.questions.filter(row => {
    if (category !== 'all' && category !== row.category) return false
    return (row.question + ' ' + row.answer).toLowerCase().includes(query)
  })
  return props.compact ? matches.slice(0, 5) : matches
})
</script>
<template>
  <div class="help-list" :class="{ compact }">
    <BaseAsyncNotice
      v-if="faq.status !== 'ready'"
      :state="faq.status"
      @retry="faq.load"
    />
    <details
      v-disclosure
      v-enter-view
      v-for="(row, index) in faq.status === 'ready' ? filtered : []"
      :key="row.id || row.question"
      :open="index === 0"
    >
      <summary>{{ row.question }}<SvgIcon :icon="ChevronDownIcon" /></summary>
      <div>
        <p>{{ row.answer }}</p>
      </div>
    </details>
    <p
      class="faq-empty"
      role="status"
      v-if="faq.status === 'ready' && !filtered.length"
    >
      {{
        faq.questions.length
          ? $t('faq_messages_no_matches')
          : $t('faq_messages_unpublished')
      }}
    </p>
  </div>
</template>
<style scoped>
.help-list {
  display: grid;
  align-content: start;
  gap: 12px;
}
details {
  border: 1px solid var(--line);
  border-radius: 16px;
  background: rgb(255 255 255 / 4%);
  overflow: hidden;
}
details[open] {
  border-color: #425785;
  background: linear-gradient(120deg, #101d3c, #101321);
}
summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  min-height: 56px;
  padding: 13px 20px;
  font-weight: 650;
  list-style: none;
}
summary::-webkit-details-marker {
  display: none;
}
@media (hover: hover) {
  summary:hover {
    background: #182841;
  }
}
summary:focus-visible {
  outline-offset: -3px;
  border-radius: 14px;
}
summary:active {
  background: #23395a;
  box-shadow: inset 0 1px 5px #02071380;
}
summary svg {
  flex: none;
  padding: 6px;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: #ffffff0d;
  transition: transform 0.5s;
}
summary[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
.faq-empty {
  padding: 22px 24px;
  border: 1px solid var(--line);
  border-radius: 18px;
}
details p {
  padding: 0 20px 20px;
  font-size: 0.94rem;
}
</style>
<style scoped>
@media (max-width: 760px) {
  .compact details:nth-child(n + 5) {
    display: none;
  }
}
</style>
