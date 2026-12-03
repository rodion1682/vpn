<script setup>
defineProps({
  id: String,
  title: String,
  hint: String,
  art: String,
  step: Number,
})
</script>
<template>
  <section
    v-enter-view
    :id="id"
    class="glass option-block"
    tabindex="-1"
    :aria-labelledby="id + '-title'"
  >
    <div class="block-heading">
      <img
        :src="'/art/' + art + '.webp'"
        alt=""
        width="58"
        height="58"
        loading="lazy"
      />
      <div>
        <h3 :id="id + '-title'">
          <slot name="heading">{{ title }}</slot>
        </h3>
        <p v-if="hint">
          <slot name="hint">{{ hint }}</slot>
        </p>
      </div>
      <span class="step-index">{{
        String(step).padStart(2, '0') + ' / 05'
      }}</span>
    </div>
    <slot />
  </section>
</template>
