<script setup>
import { useI18n } from 'vue-i18n'

defineProps({ cabinet: Boolean })

const { t } = useI18n()
</script>

<template>
  <RouterLink class="site-logo" to="/" :aria-label="t('common_logo_home')">
    <picture>
      <source
        :media="cabinet ? '(max-width: 820px)' : '(max-width: 375px)'"
        :srcset="'/brand/logo-mob.svg'"
        width="34"
        height="34"
      />
      <img src="/brand/logo-desk.svg" width="140" height="34" alt="TunnelVPN" />
    </picture>
    <span class="system-logo">TunnelVPN</span>
  </RouterLink>
</template>

<style scoped>
.site-logo {
  display: inline-flex;
  align-items: center;
  flex: none;
  min-height: 44px;
}
picture,
img {
  display: block;
}
img {
  height: 34px;
  width: auto;
}
@media (max-width: 760px) {
  img {
    height: 30px;
  }
}
@media (max-width: 375px) {
  img {
    height: 34px;
  }
  .site-logo {
    min-width: 44px;
  }
}
.system-logo {
  display: none;
}
@media (forced-colors: active) {
  .site-logo picture {
    display: none;
  }
  .system-logo {
    display: inline;
    color: LinkText;
    font-weight: 700;
  }
}
</style>
