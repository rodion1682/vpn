<script setup>
import { useRouter } from 'vue-router'
import { useAuth } from '@/stores/auth'
import { useDisplay } from '@/composables/useDisplay'
import BaseButton from '@/components/base/BaseButton.vue'

defineOptions({ inheritAttrs: false })

const auth = useAuth()
const router = useRouter()
const { t } = useDisplay()
function signOut() {
  if (!auth.loggedIn) return

  auth.logout()
  return router.replace({ name: 'login' })
}
</script>
<template>
  <BaseButton v-bind="$attrs" @click="signOut">
    <slot>{{ t('common_sign_out') }}</slot>
  </BaseButton>
</template>
