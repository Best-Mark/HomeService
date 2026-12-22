<template>
  <div class="desktop-shell">
    <aside class="desktop-sidebar">
      <div class="desktop-logo">
        <img v-if="site.info.logo" :src="site.info.logo" alt="" class="desktop-logo-img" />
        <span>{{ site.info.title }} · 服务</span>
      </div>
      <nav class="desktop-nav">
        <RouterLink
          v-for="item in NAV_ITEMS"
          :key="item.path"
          :to="item.path"
          class="desktop-nav-item"
          :class="{ active: isActive(item.path) }"
        >
          <span class="desktop-nav-icon" v-html="iconOf(item.icon)"></span>
          <span>{{ item.label }}</span>
        </RouterLink>
        <RouterLink to="/worker" class="desktop-nav-item" :class="{ active: route.path === '/worker' }">
          <span class="desktop-nav-icon">⚒</span><span>师傅工作台</span>
        </RouterLink>
      </nav>
      <div class="desktop-side-foot">
        <strong>安心服务，就在身边</strong>
        持证师傅 · 平台托管 · 售后无忧
      </div>
    </aside>

    <div class="desktop-main">
      <header class="desktop-topbar">
        <div class="topbar-title">{{ route.meta.title || site.info.title }}</div>
        <div class="topbar-user">
          <span class="topbar-avatar">{{ (auth.profile?.nickname || '客').slice(0, 1) }}</span>
          <span class="muted">{{ auth.profile?.nickname || '访客' }}</span>
          <button v-if="auth.isLogged" class="link-btn" @click="auth.logout(); router.push('/login')">退出</button>
        </div>
      </header>
      <main class="desktop-content">
        <RouterView v-slot="{ Component }">
          <Transition name="page" mode="out-in">
            <component :is="Component" />
          </Transition>
        </RouterView>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { NAV_ITEMS } from '@/config/nav';
import { useAuthStore } from '@/stores/auth';
import { useSiteStore } from '@/stores/site';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const site = useSiteStore();

onMounted(() => { auth.loadProfile(); });

function isActive(path: string) {
  if (path === '/') return route.path === '/';
  return route.path === path || route.path.startsWith(path + '/');
}

const ICONS: Record<string, string> = {
  home: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/></svg>',
  discover: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>',
  publish: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  orders: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6"/></svg>',
  mine: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4.5 20c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6"/></svg>',
};
function iconOf(key: string) { return ICONS[key] || '·'; }
</script>
