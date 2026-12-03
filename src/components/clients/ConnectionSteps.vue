<script setup>
import { computed } from 'vue'
const props = defineProps({ platform: String })
const steps = computed(() => [
  [
    'Установите приложение',
    props.platform === 'ios'
      ? 'Happ или Hiddify из App Store — оба бесплатные.'
      : 'Скачайте Happ или Hiddify для своей платформы по ссылке из списка.',
  ],
  [
    'Добавьте подписку',
    'Нажмите «Открыть в Happ» или отсканируйте QR-код. Можно и вручную: скопируйте ссылку, в приложении «+» → «Из буфера обмена».',
  ],
  [
    'Разрешите VPN',
    props.platform === 'ios'
      ? 'iOS попросит добавить конфигурацию VPN — нажмите «Разрешить».'
      : 'Подтвердите запрос на настройку VPN, если он появится на вашем устройстве.',
  ],
  [
    'Выберите страну и подключитесь',
    'Все ваши страны уже в списке. Переключаться между ними можно в любой момент.',
  ],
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
