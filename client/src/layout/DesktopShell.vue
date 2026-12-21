<template>
  <div class="desktop-shell">
    <aside class="desktop-sidebar">
      <div class="desktop-logo">安心到家 · 服务</div>
      <nav class="desktop-nav">
        <RouterLink
          v-for="item in NAV_ITEMS"
          :key="item.path"
          :to="item.path"
          class="desktop-nav-item"
          :class="{ active: isActive(item.path) }"
        >
          <span>{{ iconOf(item.icon) }}</span>
          <span>{{ item.label }}</span>
        </RouterLink>
        <RouterLink to="/worker" class="desktop-nav-item" :class="{ active: route.path === '/worker' }">
          <span>⚒</span><span>师傅工作台</span>
        </RouterLink>
      </nav>
    </aside>

    <div class="desktop-main">
      <header class="desktop-topbar">
        <div class="topbar-title">{{ route.meta.title || '安心到家' }}</div>
        <div class="topbar-user row">
          <span class="muted">{{ auth.profile?.nickname || '未登录' }}</span>
          <button v-if="auth.isLogged" class="link-btn" @click="auth.logout(); router.push('/login')">退出</button>
        </div>
      </header>
      <main class="desktop-content">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { NAV_ITEMS } from '@/config/nav';
import { useAuthStore } from '@/stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

onMounted(() => {
  auth.loadProfile();
});

function isActive(path: string) {
  if (path === '/') return route.path === '/';
  return route.path === path || route.path.startsWith(path + '/');
}

const ICONS: Record<string, string> = {
  home: '⌂', discover: '◎', publish: '＋', orders: '▤', mine: '◉',
};
function iconOf(key: string) {
  return ICONS[key] ?? '·';
}
</script>

<style scoped>
.topbar-title {
  font-size: 16px;
  font-weight: 600;
}
.topbar-user {
  gap: 12px;
}
.link-btn {
  border: 0;
  background: transparent;
  color: var(--brand);
  cursor: pointer;
  font-size: 14px;
}
</style>
