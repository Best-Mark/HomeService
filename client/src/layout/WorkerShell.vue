<template>
  <div class="worker-shell">
    <header class="worker-header">
      <div class="worker-brand">
        <span class="worker-mark">安</span>
        <div>
          <strong>安心到家 · 师傅端</strong>
          <small>接单 · 推广 · 提现，一部手机全搞定</small>
        </div>
      </div>
      <RouterLink to="/" class="worker-back">客户版 ›</RouterLink>
    </header>

    <main class="worker-main">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <nav class="worker-tabbar">
      <RouterLink
        v-for="item in WORKER_NAV_ITEMS"
        :key="item.path"
        :to="item.path"
        class="worker-tab"
        :class="{ active: isActive(item.path), publish: item.path === '/worker/services' }"
      >
        <span class="worker-tab-icon" v-html="iconOf(item.icon)"></span>
        <span class="worker-tab-label">{{ item.label }}</span>
      </RouterLink>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import { WORKER_NAV_ITEMS } from '@/config/nav';

const route = useRoute();

function isActive(path: string) {
  return route.path === path || route.path.startsWith(path + '/');
}

const ICONS: Record<string, string> = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/></svg>',
  orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6"/></svg>',
  publish: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12h3M3 9h18"/></svg>',
  mine: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4.5 20c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6"/></svg>',
};
function iconOf(key: string) {
  return ICONS[key] || '';
}
</script>

<style scoped>
.worker-shell {
  min-height: 100vh;
  background: linear-gradient(180deg, #f2f9f6 0, var(--bg) 260px);
}
.worker-header {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  max-width: 560px;
  margin: 0 auto;
  padding: 14px 16px 10px;
  background: rgba(250, 248, 245, 0.96);
  border-bottom: 1px solid var(--border);
}
.worker-brand { display: flex; align-items: center; }
.worker-mark {
  width: 34px; height: 34px; border-radius: 11px;
  background: linear-gradient(135deg, #1c9a7a, #12745e);
  color: #fff; font-weight: 700; font-size: 15px;
  display: flex; align-items: center; justify-content: center;
  margin-right: 10px;
}
.worker-brand strong { display: block; font-size: 15px; letter-spacing: 0.2px; }
.worker-brand small { display: block; color: var(--muted); font-size: 11px; margin-top: 1px; }
.worker-back { color: var(--brand); font-size: 13px; text-decoration: none; }
.worker-main {
  max-width: 560px;
  margin: 0 auto;
  padding: 12px 14px 4px;
}
.worker-tabbar {
  position: fixed;
  left: 0; right: 0; bottom: 0;
  z-index: 110;
  height: calc(62px + constant(safe-area-inset-bottom, 0px));
  height: calc(62px + env(safe-area-inset-bottom, 0px));
  padding-bottom: constant(safe-area-inset-bottom, 0px);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  display: flex;
  align-items: stretch;
  background: rgba(255, 255, 255, 0.98);
  border-top: 1px solid var(--border);
  box-shadow: 0 -6px 24px rgba(34, 51, 46, 0.05);
}
.worker-tab {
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
.worker-tab:active { transform: scale(0.94); }
.worker-tab.active { color: var(--brand); font-weight: 700; }
.worker-tab-icon { width: 23px; height: 23px; display: block; }
.worker-tab-icon :deep(svg) { width: 100%; height: 100%; display: block; }
.worker-tab-label { margin-top: 3px; }
.worker-tab.publish .worker-tab-icon {
  width: 40px; height: 40px; margin-top: -16px;
  border-radius: 50%;
  background: linear-gradient(135deg, #e08f5a, #c9743f);
  color: #fff;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 6px 16px rgba(224, 143, 90, 0.3);
}
.worker-tab.publish .worker-tab-icon :deep(svg) { width: 21px; height: 21px; }
.worker-tab.publish .worker-tab-label { color: #b96a3d; margin-top: 2px; }
</style>
