import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { fieldIssue, fieldIssueMessage } from '@/utils/fieldValidation'

export function useFieldValidation(field, value, messages) {
  const { t } = useI18n()
  const touched = ref(false)
  const issue = ref('')

  const validationMessage = computed(() => {
    const message = messages?.()[issue.value]
    if (message) return message
    return fieldIssueMessage(t, issue.value, field.value)
  })

  function refresh() {
    if (touched.value && field.value) issue.value = fieldIssue(field.value)
  }

  function validate() {
    if (!field.value?.form?.noValidate) return
    touched.value = true
    refresh()
  }

  watch(value, refresh, { flush: 'post' })

  return { touched, validationMessage, validate, refresh }
}
