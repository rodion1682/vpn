<script setup>
import SelectionMark from './SelectionMark.vue'
import { computed, ref, useId, watch } from 'vue'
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

const selectedLabel = computed(
  () =>
    props.valueLabel ??
    props.options.find(option => option.value === value.value)?.label ??
    value.value,
)

const listId = useId()
const open = ref(false)
const active = ref(0)
const list = ref(null)
let prefix = ''
let lastKeyTime = 0

function show() {
  active.value = Math.max(
    0,
    props.options.findIndex(item => item.value === value.value),
  )
  open.value = true
}

function revealActiveOption() {
  const option = list.value?.children[active.value]

  if (!open.value || !option) return

  const top = option.offsetTop
  const bottom = top + option.offsetHeight

  if (top < list.value.scrollTop) list.value.scrollTop = top
  else if (bottom > list.value.scrollTop + list.value.clientHeight)
    list.value.scrollTop = bottom - list.value.clientHeight
}

watch([open, active], revealActiveOption, { flush: 'post' })

function choose(index) {
  const option = props.options[index]
  if (!option || option.disabled) return

  value.value = option.value
  open.value = false
}

function selectByPrefix(event) {
  if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey)
    return
  const now = Date.now()
  prefix = (now - lastKeyTime < 650 ? prefix : '') + event.key.toLowerCase()
  lastKeyTime = now
  if (!open.value) show()
  const index = props.options.findIndex(
    item =>
      String(item.value).toLowerCase().startsWith(prefix) ||
      item.label.toLowerCase().startsWith(prefix),
  )
  if (index >= 0) active.value = index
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
    show()
    return
  }

  const last = props.options.length - 1

  if (event.key === 'Home') active.value = 0
  else if (event.key === 'End') active.value = last
  else if (event.key === 'ArrowDown')
    active.value = Math.min(last, active.value + 1)
  else if (event.key === 'ArrowUp') active.value = Math.max(0, active.value - 1)
  else choose(active.value)
}

watch(() => props.options, closeList)

function closeList() {
  open.value = false
}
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
      :aria-activedescendant="open ? listId + '-' + active : undefined"
      @click="open ? (open = false) : show()"
      @keydown="handleKey"
      @blur="open = false"
    >
      <slot>{{ selectedLabel }}</slot> <SvgIcon :icon="ChevronDownIcon" />
    </BaseButton>
    <Transition name="popover">
      <ul
        :inert="!open"
        v-show="open"
        ref="list"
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
          :class="{ active: active === index }"
          @pointerdown.prevent
          @click="choose(index)"
        >
          <span>{{ item.label }}</span>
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
li[aria-disabled='true'] {
  color: var(--muted);
  cursor: not-allowed;
}
li:hover,
.active {
  background: #22354c;
}
[aria-selected='true'] {
  color: var(--cyan);
  background: #193052;
}
</style>
