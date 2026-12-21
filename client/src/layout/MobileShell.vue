<template>
  <div class="mobile-shell">
    <RouterView />
    <nav class="tabbar">
      <RouterLink
        v-for="item in NAV_ITEMS"
        :key="item.path"
        :to="item.path"
        class="tabbar-item"
        :class="{ active: isActive(item.path) }"
      >
        <span class="tabbar-icon">{{ iconOf(item.icon) }}</span>
        <span class="tabbar-label">{{ item.label }}</span>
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

const ICONS: Record<string, string> = {
  home: '⌂',
  discover: '◎',
  publish: '＋',
  orders: '▤',
  mine: '◉',
};
function iconOf(key: string) {
  return ICONS[key] ?? '·';
}
</script>

<style scoped>
.tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: calc(56px + env(safe-area-inset-bottom, 0px));
  padding-bottom: env(safe-area-inset-bottom, 0px);
  background: #fff;
  border-top: 1px solid var(--border);
  display: flex;
  z-index: 110;
}
.tabbar-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  color: var(--muted);
  font-size: 12px;
}
.tabbar-item.active {
  color: var(--brand);
}
.tabbar-icon {
  font-size: 22px;
  line-height: 1.1;
}
.tabbar-label {
  margin-top: 2px;
}
</style>
