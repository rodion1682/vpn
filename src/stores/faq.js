import { computed } from 'vue'
import { defineStore } from 'pinia'
import { usePublicList } from '@/composables/usePublicList'

export const useFaqStore = defineStore('faq', () => {
  const { rows, status, load } = usePublicList('/faq')

  const questions = computed(() =>
    (rows.value || []).filter(
      row =>
        typeof row?.question === 'string' &&
        row.question.trim() &&
        typeof row.answer === 'string' &&
        row.answer.trim(),
    ),
  )

  return { questions, status, load }
})
