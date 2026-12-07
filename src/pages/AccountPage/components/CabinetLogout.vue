<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/stores/auth'
import { useDisplay } from '@/composables/useDisplay'
import BaseButton from '@/components/base/BaseButton.vue'

defineOptions({ inheritAttrs: false })

const auth = useAuth()
const router = useRouter()
const { t } = useDisplay()
const state = ref('idle')

async function signOut() {
  if (state.value === 'loading') return
  state.value = 'loading'
  try {
    await auth.logout()
    await router.replace('/')
  } catch {
    state.value = 'error'
  }
}
</script>
<template>
  <BaseButton v-bind="$attrs" :disabled="state === 'loading'" @click="signOut">
    <slot>{{ t('common_sign_out') }}</slot>
  </BaseButton>
  <p v-if="state === 'error'" role="status">{{ t('common_logout_failed') }}</p>
</template>
