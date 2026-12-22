<template>
  <div class="page">
    <div class="page-head rise">
      <div class="eyebrow">MY FAVORITES</div>
      <h1 class="page-title">我的关注</h1>
      <p class="page-sub">关注的师傅都在这里，下次直接指定 TA 上门</p>
    </div>

    <div v-if="loading" class="pc-grid">
      <div v-for="i in 2" :key="i" class="card skeleton-card">
        <div class="skeleton sk-line sk-wide"></div>
        <div class="skeleton sk-line"></div>
      </div>
    </div>

    <div v-else-if="list.length" class="pc-grid">
      <div v-for="w in list" :key="w.id" class="card fav-card rise">
        <div class="row between">
          <div class="row">
            <span class="avatar avatar-sm">{{ (w.realName || '师').slice(0, 1) }}</span>
            <strong>{{ w.realName }}</strong>
          </div>
          <span class="pill">⭐ {{ w.rating || '5.00' }} 分</span>
        </div>
        <div class="muted">完成 {{ w.completedOrders || 0 }} 单 · {{ (w.skills || []).join('、') || '暂未开通工种' }}</div>
        <div class="fav-actions">
          <button class="btn-primary small" @click="choose(w)">指定 TA 上门 ›</button>
          <button class="fav-remove" :disabled="busyId === w.id" @click="remove(w)">取消关注</button>
        </div>
      </div>
    </div>

    <div v-else class="empty rise-2">
      <div class="empty-icon">☆</div>
      <div class="empty-title">还没有关注的师傅</div>
      <div class="empty-desc">在「找师傅」里点关注，用得顺手下次直接指定</div>
      <button class="btn-primary" @click="router.push('/discover')">去找师傅</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import { showToast } from '@/utils/toast';

const router = useRouter();
const list = ref<any[]>([]);
const loading = ref(true);
const busyId = ref<number | null>(null);

async function load() {
  loading.value = true;
  try {
    list.value = (await api.myFavorites()) || [];
  } catch (e) {
    showToast((e as Error).message || '关注列表加载失败', 'error');
    list.value = [];
  } finally {
    loading.value = false;
  }
}

onMounted(load);

function choose(w: any) {
  const first = (w.skills || [])[0] || '';
  router.push({
    path: '/publish',
    query: { workerId: String(w.id), workerName: w.realName || '', ...(first ? { skill: first } : {}) },
  });
}

async function remove(w: any) {
  if (busyId.value !== null) return;
  busyId.value = w.id;
  try {
    await api.unfavoriteWorker(w.id);
    showToast('已取消关注', 'success');
    await load();
  } catch (e) {
    showToast((e as Error).message || '操作失败', 'error');
  } finally {
    busyId.value = null;
  }
}
</script>

<style scoped>
.fav-card { padding: 16px; }
.fav-card .muted { margin-top: 8px; font-size: 13px; }
.fav-actions { display: flex; gap: 10px; margin-top: 12px; align-items: center; }
.fav-remove { border: 1px solid var(--border-strong); background: #fff; border-radius: var(--r-pill); padding: 7px 12px; font-size: 12px; color: var(--muted); }
.skeleton-card { height: 110px; }
.sk-line { height: 14px; margin-bottom: 12px; }
.sk-wide { width: 60%; }
</style>
