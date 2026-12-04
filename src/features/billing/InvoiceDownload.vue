<script setup>
import { onScopeDispose, ref } from 'vue'
import { api } from '@/services/apiClient'
import BaseButton from '../../components/base/BaseButton.vue'

const props = defineProps({
  path: { type: String, required: true },
  filename: { type: String, required: true },
})

const busy = ref(false)
const failed = ref(false)
let controller

onScopeDispose(() => controller?.abort())

async function download() {
  if (busy.value) return
  busy.value = true
  failed.value = false
  controller = new AbortController()
  try {
    const blob = await api(props.path, {
      privateRequest: true,
      pdf: true,
      signal: controller.signal,
    })
    if (controller.signal.aborted) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = props.filename + '.pdf'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch {
    if (!controller.signal.aborted) failed.value = true
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <BaseButton variant="text" :disabled="busy" @click="download">{{
    $t('invoice.download')
  }}</BaseButton>
  <small v-if="failed" role="status">{{ $t('invoice.downloadFailed') }}</small>
</template>
