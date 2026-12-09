<script>
import { shallowReactive } from 'vue'

const failures = shallowReactive(new Set())
</script>
<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import { onScopeDispose } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseButton from './BaseButton.vue'

defineProps({ message: String })

const emit = defineEmits(['retry'])

const { t } = useI18n()
const retry = () => emit('retry')

failures.add(retry)

onScopeDispose(() => failures.delete(retry))

function retryFailedLoads() {
  for (const retryLoad of [...failures]) retryLoad()
}
</script>

<template>
  <BaseNotice
    v-if="failures.values().next().value === retry"
    tone="error"
    :title="failures.size === 1 && message ? message : t('common_error')"
  >
    <template #actions>
      <BaseButton variant="text" @click="retryFailedLoads">{{
        t('common_retry')
      }}</BaseButton>
    </template>
  </BaseNotice>
</template>
