<template>
  <div class="mobile-shell">
    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
    <nav class="tabbar">
      <RouterLink
        v-for="item in NAV_ITEMS"
        :key="item.path"
        :to="item.path"
        class="tabbar-item"
        :class="{ active: isActive(item.path), publish: item.path === '/publish' }"
      >
        <span class="tabbar-icon" v-html="iconOf(item.icon)"></span>
        <span class="tabbar-label">{{ item.label }}</span>
        <span class="tabbar-dot"></span>
      </RouterLink>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import { NAV_ITEMS } from '@/config/nav';

const route = useRoute();

function isActive(path: string) {
  if (path === '/') return route.path === '/';
  return route.path === path || route.path.startsWith(path + '/');
}

/** 线性图标（内联 SVG，老 WebView 友好，无额外依赖） */
const ICONS: Record<string, string> = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.5 20v-6h5v6"/></svg>',
  discover: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/><path d="M11 8v6M8 11h6"/></svg>',
  publish: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
  mine: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4.5 20c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6"/></svg>',
};
function iconOf(key: string) {
  return ICONS[key] || '';
}
</script>

<style scoped>
.tabbar {
  position: fixed;
  left: 0; right: 0; bottom: 0;
  height: calc(var(--tabbar-h) + constant(safe-area-inset-bottom, 0px));
  height: calc(var(--tabbar-h) + env(safe-area-inset-bottom, 0px));
  padding-bottom: constant(safe-area-inset-bottom, 0px);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  background: rgba(255, 255, 255, 0.97);
  border-top: 1px solid var(--border);
  display: flex;
  align-items: stretch;
  z-index: 110;
  box-shadow: 0 -6px 24px rgba(34, 51, 46, 0.05);
}
.tabbar-item {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  color: var(--muted);
  font-size: 11px;
  transition: color var(--dur) var(--ease), transform var(--dur) var(--ease);
}
.tabbar-item:active { transform: scale(0.94); }
.tabbar-item.active { color: var(--brand); font-weight: 700; }
.tabbar-icon { width: 23px; height: 23px; display: block; }
.tabbar-icon :deep(svg) { width: 100%; height: 100%; display: block; }
.tabbar-label { margin-top: 3px; letter-spacing: 0.2px; }
.tabbar-dot {
  position: absolute; bottom: 5px; width: 4px; height: 4px; border-radius: 50%;
  background: var(--brand); opacity: 0; transform: scale(0.6);
  transition: opacity var(--dur) var(--ease), transform var(--dur) var(--ease);
}
.tabbar-item.active .tabbar-dot { opacity: 1; transform: scale(1); }

/* 中间发布入口：主色凸起，引导点击 */
.tabbar-item.publish .tabbar-icon {
  width: 42px; height: 42px;
  margin-top: -18px;
  border-radius: 50%;
  background: linear-gradient(135deg, #1c9a7a, #12745e);
  color: #fff;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 6px 16px rgba(23, 132, 107, 0.3);
  transition: transform var(--dur) var(--ease), box-shadow var(--dur) var(--ease);
}
.tabbar-item.publish .tabbar-icon :deep(svg) { width: 22px; height: 22px; }
.tabbar-item.publish.active .tabbar-icon { transform: scale(1.05); }
.tabbar-item.publish:active .tabbar-icon { transform: scale(0.92); }
.tabbar-item.publish .tabbar-label { color: var(--brand-dark); margin-top: 4px; }
.tabbar-item.publish .tabbar-dot { display: none; }
</style>
