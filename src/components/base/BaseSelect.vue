<script setup>
import { computed, ref, toRef, useId, watch } from 'vue'
import SelectionMark from './SelectionMark.vue'
import BaseButton from './BaseButton.vue'
import SvgIcon from '../icons/SvgIcon.vue'
import { ChevronDownIcon } from '../icons/index.js'

const props = defineProps({
  options: { type: Array, required: true },
  label: { type: String, required: true },
  valueLabel: String,
  disabled: Boolean,
  showSelection: { type: Boolean, default: true },
})
const value = defineModel({ type: [String, Number], required: true })

const options = toRef(props, 'options')
const selectedLabel = computed(
  () =>
    props.valueLabel ??
    options.value.find(option => option.value === value.value)?.label ??
    value.value,
)

const listId = useId()
const open = ref(false)
const activeIndex = ref(0)
const listbox = ref(null)
let prefix = ''
let lastKeyTime = 0

function openList() {
  activeIndex.value = Math.max(
    0,
    options.value.findIndex(item => item.value === value.value),
  )
  open.value = true
}

function toggleList() {
  if (open.value) closeList()
  else openList()
}

function revealActiveOption() {
  const box = listbox.value
  const option = box?.children[activeIndex.value]

  if (!open.value || !option) return

  const top = option.offsetTop
  const bottom = top + option.offsetHeight

  if (top < box.scrollTop) box.scrollTop = top
  else if (bottom > box.scrollTop + box.clientHeight)
    box.scrollTop = bottom - box.clientHeight
}

function choose(index) {
  const option = options.value[index]
  if (!option || option.disabled) return

  value.value = option.value
  closeList()
}

function selectByPrefix(event) {
  if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey)
    return
  const now = Date.now()
  prefix = (now - lastKeyTime < 650 ? prefix : '') + event.key.toLowerCase()
  lastKeyTime = now
  if (!open.value) openList()
  const index = options.value.findIndex(
    item =>
      String(item.value).toLowerCase().startsWith(prefix) ||
      item.label.toLowerCase().startsWith(prefix),
  )
  if (index >= 0) activeIndex.value = index
}

function handleKey(event) {
  const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ']

  if (event.key === 'Escape') {
    if (open.value) {
      event.preventDefault()
      event.stopPropagation()
    }
    open.value = false
    return
  }
  if (!keys.includes(event.key)) {
    selectByPrefix(event)
    return
  }
  event.preventDefault()
  if (!open.value) {
    openList()
    return
  }

  const last = options.value.length - 1

  if (event.key === 'Home') activeIndex.value = 0
  else if (event.key === 'End') activeIndex.value = last
  else if (event.key === 'ArrowDown')
    activeIndex.value = Math.min(last, activeIndex.value + 1)
  else if (event.key === 'ArrowUp')
    activeIndex.value = Math.max(0, activeIndex.value - 1)
  else choose(activeIndex.value)
}

function closeList() {
  open.value = false
}

watch([open, activeIndex], revealActiveOption, { flush: 'post' })
watch(options, closeList)
</script>
<template>
  <div class="base-select">
    <BaseButton
      variant="pill"
      role="combobox"
      :disabled="disabled || !options.length"
      :aria-label="label + ': ' + selectedLabel"
      :aria-expanded="open"
      :aria-controls="listId"
      :aria-activedescendant="open ? listId + '-' + activeIndex : undefined"
      @click="toggleList"
      @keydown="handleKey"
      @blur="closeList"
    >
      <slot name="leading" /><slot>{{ selectedLabel }}</slot>
      <SvgIcon :icon="ChevronDownIcon" />
    </BaseButton>
    <Transition name="popover">
      <ul
        :inert="!open"
        v-show="open"
        ref="listbox"
        :id="listId"
        class="glass"
        role="listbox"
        :aria-label="label"
      >
        <li
          v-for="(item, index) in options"
          :id="listId + '-' + index"
          :key="item.value"
          role="option"
          :aria-selected="value === item.value"
          :aria-disabled="item.disabled || undefined"
          class="selection-control"
          :class="{ active: activeIndex === index }"
          @mousedown.prevent
          @click="choose(index)"
        >
          <slot name="option" :option="item"
            ><span>{{ item.label }}</span></slot
          >
          <SelectionMark
            v-if="showSelection"
            :selected="value === item.value"
          />
        </li>
      </ul>
    </Transition>
  </div>
</template>
<style scoped>
.base-select :deep(.pill) {
  white-space: nowrap;
}
.base-select {
  position: relative;
}
ul {
  position: absolute;
  z-index: 3;
  right: 0;
  top: calc(100% + 8px);
  display: grid;
  min-width: 7rem;
  max-height: min(18rem, calc(55 * var(--layout-vh)));
  overflow-y: auto;
  padding: 6px;
  border-radius: 14px;
}
li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0.55rem 0.8rem;
  border-radius: 8px;
  cursor: pointer;
}
li:hover,
.active {
  background: #22354c;
}
[aria-selected='true'] {
  color: var(--cyan);
  background: #193052;
}
[aria-disabled='true'] {
  cursor: not-allowed;
  opacity: 0.6;
}
</style>
