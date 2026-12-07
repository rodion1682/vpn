<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const props = defineProps({ platform: String })

const steps = computed(() => [
  [
    t('home_connect_steps_install_title'),
    props.platform === 'ios'
      ? t('connection_guide_ios_download')
      : t('connection_guide_download'),
  ],
  [t('connection_guide_add_subscription'), t('connection_guide_import_help')],
  [
    t('connection_guide_allow_vpn'),
    props.platform === 'ios'
      ? t('connection_guide_ios_permission')
      : t('connection_guide_system_permission'),
  ],
  [t('connection_guide_select_location'), t('connection_guide_switch_help')],
])
</script>
<template>
  <ol class="connection-steps">
    <li v-for="([title, description], index) in steps" :key="title">
      <span aria-hidden="true">{{ index + 1 }}</span>
      <div>
        <h3>{{ title }}</h3>
        <p>{{ description }}</p>
      </div>
    </li>
  </ol>
</template>
<style scoped>
.connection-steps {
  display: grid;
  gap: 18px;
  padding: 0;
  list-style: none;
}
li {
  display: flex;
  gap: 16px;
}
li > span {
  flex: none;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  font-size: 0.86rem;
  font-weight: 650;
  border: 1px solid #536fa9;
  background: #172a58;
}
h3 {
  font-size: 1rem;
  font-weight: 650;
}
p {
  font-size: 0.92rem;
  margin-top: 4px;
  line-height: 1.55;
}
</style>
