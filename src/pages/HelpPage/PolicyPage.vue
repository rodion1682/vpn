<script setup>
import { computed, ref, watch, onWatcherCleanup } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/services/apiClient'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import MissingPage from '@/components/help/MissingPage.vue'
import { policyBlocks } from './utils/policyBlocks'
import PolicyText from './components/PolicyText.vue'
import { usePagesStore } from '@/stores/pages'

const route = useRoute()
const pages = usePagesStore()

pages.load()

const headings = computed(
  () => page.value?.blocks.filter(block => block.id) ?? [],
)

const page = ref(null)
const state = ref('loading')
const revision = ref(0)

watch(policyRequest, loadPolicy, { immediate: true })

function policyRequest() {
  return { slug: route.params.slug, revision: revision.value }
}

function parsePolicy(response) {
  const data = response?.data ?? response
  const content = data?.content ?? data?.body
  if (!data?.title || typeof content !== 'string')
    throw new Error('Invalid policy')
  return { title: data.title, blocks: policyBlocks(content) }
}

async function loadPolicy({ slug }) {
  const controller = new AbortController()
  onWatcherCleanup(() => controller.abort())
  const { signal } = controller
  state.value = 'loading'
  try {
    const response = await api('/static-pages/' + encodeURIComponent(slug), {
      signal,
    })
    if (signal.aborted) return
    page.value = parsePolicy(response)
    state.value = 'ready'
  } catch (error) {
    if (!signal.aborted)
      state.value = error.status === 404 ? 'missing' : 'error'
  }
}
</script>
<template>
  <MissingPage v-if="state === 'missing'" />
  <main v-else class="public-page policy-page">
    <div class="shell">
      <BaseAsyncNotice
        v-if="state !== 'ready'"
        :state="state"
        @retry="revision++"
      />
      <template v-else>
        <header v-enter-view class="public-heading">
          <span class="eyebrow"><i></i>{{ $t('site_documents') }}</span>
          <h1>{{ page.title }}</h1>
        </header>
        <div
          class="policy-layout"
          :class="{ 'has-nav': headings.length || pages.links.length }"
        >
          <aside v-if="headings.length || pages.links.length">
            <nav
              v-if="headings.length"
              class="glass policy-nav"
              :aria-label="$t('documents_contents')"
            >
              <h2>{{ $t('documents_contents') }}</h2>
              <a
                v-for="(item, index) in headings"
                :key="item.id"
                :href="'#' + item.id"
                ><b>{{ index + 1 }}.</b
                >{{ item.text.replace(/^\d+\.\s*/, '') }}</a
              >
            </nav>
            <nav
              v-if="pages.links.length"
              class="related"
              :aria-label="$t('documents_related')"
            >
              <h2>{{ $t('documents_related') }}</h2>
              <a
                v-for="link in pages.links"
                :key="link.href"
                :href="link.href"
                :aria-current="route.path === link.href ? 'page' : undefined"
                >{{ link.titleKey ? $t(link.titleKey) : link.title }}</a
              >
            </nav>
          </aside>
          <article v-enter-view class="glass policy">
            <template v-for="(block, index) in page.blocks" :key="index">
              <h2 tabindex="-1" v-if="block.id" :id="block.id">
                {{ block.text }}
              </h2>
              <component v-else-if="block.items" :is="block.tag"
                ><li v-for="(parts, i) in block.items" :key="i">
                  <PolicyText :parts="parts" /></li
              ></component>
              <p v-else><PolicyText :parts="block.parts" /></p>
            </template>
            <p v-if="!page.blocks.length">
              {{ $t('documents_unpublished') }}
            </p>
          </article>
        </div>
      </template>
    </div>
  </main>
</template>
<style scoped>
.policy-page {
  --page-art: url('/art/v2/policy-page.webp');
}
.policy-layout {
  max-width: 900px;
  margin-inline: auto;
}
.policy-layout.has-nav {
  max-width: none;
  display: grid;
  grid-template-columns: minmax(200px, 300px) minmax(0, 1fr);
  gap: clamp(20px, 3vw, 40px);
  align-items: start;
}
.policy,
.policy-nav {
  overflow-wrap: anywhere;
}
.policy {
  min-width: 0;
  padding: clamp(22px, 3.8vw, 56px);
}
.policy h2 {
  font-size: clamp(1.2rem, 1.8vw, 1.5rem);
  scroll-margin-top: 24px;
}
.policy h2:not(:first-child) {
  margin-top: 42px;
  border-top: 1px solid var(--line);
  padding-top: 26px;
}
.policy p,
.policy li {
  margin-top: 10px;
  line-height: 1.75;
  white-space: pre-line;
}
.policy ul,
.policy ol {
  padding-inline-start: 24px;
  margin-block: 14px;
  color: var(--muted);
}
.policy ul {
  list-style: disc;
}
.policy ol {
  list-style: decimal;
}
.policy-nav,
.related {
  padding: 18px 14px;
  display: grid;
  gap: 4px;
}
aside h2 {
  padding: 4px 12px;
  text-transform: uppercase;
  font-size: 0.78rem;
  color: var(--muted);
  letter-spacing: 0.08em;
}
aside a {
  padding: 8px 12px;
  border-radius: 12px;
  display: flex;
  gap: 10px;
  font-size: 0.9rem;
}
aside a:hover,
aside a:focus-visible {
  background: #17316b88;
}
.policy-nav b {
  color: var(--cyan);
}
@media (max-width: 760px) {
  .policy-layout.has-nav {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
