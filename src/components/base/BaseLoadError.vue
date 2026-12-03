<script>
import { shallowReactive } from 'vue'

// Concurrent panels share one notice. Only mounted panels participate in retry.
const failures = shallowReactive(new Set())
</script>
<script setup>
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
  <div
    v-if="failures.values().next().value === retry"
    class="notice"
    role="status"
  >
    {{ failures.size === 1 && message ? message : t('error') }}
    <BaseButton variant="text" @click="retryFailedLoads">{{
      t('retry')
    }}</BaseButton>
  </div>
</template>
