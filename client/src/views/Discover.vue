<template>
  <div class="page">
    <div class="page-head rise">
      <div class="eyebrow">NEARBY WORKERS</div>
      <h1 class="page-title">找师傅</h1>
      <p class="page-sub">按距离筛选认证师傅，也可以直接发布需求让系统智能匹配</p>
    </div>

    <div class="card filter rise rise-1">
      <div class="row between">
        <div>
          <div class="field-label" style="margin:0">距离范围</div>
          <div class="muted">越近到达越快</div>
        </div>
        <BottomSelect v-model="radius" :options="radiusOptions" label="距离范围" placeholder="选择距离" />
      </div>
      <div v-if="skill" class="filter-skill">当前筛选：<span class="tag">{{ skill }}</span></div>
    </div>

    <div v-if="loading" class="pc-grid">
      <div v-for="i in 4" :key="i" class="card skeleton-card">
        <div class="skeleton sk-line sk-avatar"></div>
        <div class="skeleton sk-line sk-wide"></div>
        <div class="skeleton sk-line"></div>
      </div>
    </div>

    <div v-else class="pc-grid">
      <button
        v-for="(w, i) in workers"
        :key="w.id"
        class="card worker-card card-hover rise"
        :class="'rise-' + (i % 6)"
        @click="chooseWorker(w)"
      >
        <div class="row between">
          <div class="row">
            <span class="avatar avatar-sm">{{ (w.name || '师').slice(0, 1) }}</span>
            <span class="worker-name">{{ w.name }}</span>
            <span class="verified">✓ 认证</span>
          </div>
          <span class="pill">⭐ {{ w.rating || '5.0' }} 分</span>
        </div>
        <div class="worker-meta">{{ w.distanceText }} · 预计 {{ w.etaMinutes }} 分钟到达 · 完成 {{ w.completedOrders }} 单</div>
        <div class="worker-tags">
          <span v-for="s in w.skills" :key="s" class="tag">{{ s }}</span>
        </div>
        <div class="worker-action">选 TA 上门 <span>›</span></div>
      </button>
    </div>

    <div v-if="!loading && !workers.length" class="empty rise-2">
      <div class="empty-icon">🔎</div>
      <div class="empty-title">这个范围暂时没有师傅</div>
      <div class="empty-desc">换个距离看看，或发布需求让系统为您智能匹配</div>
      <button class="btn-primary" @click="router.push('/publish')">发布需求，智能匹配</button>
    </div>

    <div class="dock">
      <button class="btn-primary" @click="router.push('/publish')">✦ 发布需求，智能匹配</button>
      <div class="dock-note">通常 30 秒内收到师傅响应</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import { getLocation } from '@/utils/geo';
import { showToast } from '@/utils/toast';
import BottomSelect from '@/components/BottomSelect.vue';

const route = useRoute();
const router = useRouter();
const skill = ref((route.query.skill as string) || '');
const radius = ref<number>(5000);
const radiusOptions = [
  { value: 3000, label: '3km' },
  { value: 5000, label: '5km' },
  { value: 10000, label: '10km' },
];
const workers = ref<any[]>([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    const loc = await getLocation();
    const list = await api.nearbyWorkers(loc.lat, loc.lng, Number(radius.value), skill.value || undefined);
    workers.value = list || [];
  } catch {
    workers.value = [];
  } finally {
    loading.value = false;
  }
}

onMounted(load);
watch(radius, load);

/** 选师傅 → 带技能预填发布需求，减少重复输入，促成下一步 */
function chooseWorker(w: any) {
  const first = (w.skills || [])[0] || '';
  router.push({ path: '/publish', query: first ? { skill: first } : {} });
  showToast(`已选择 ${w.name}，填写需求后优先为您匹配`, 'success');
}

defineExpose({ showToast });
</script>

<style scoped>
.page-head { margin-bottom: 14px; }
.filter { padding: 16px; }
.filter .bs-select { min-width: 120px; }
.filter-skill { margin-top: 12px; font-size: 13px; color: var(--text-soft); }
.worker-card { text-align: left; border: 1px solid var(--border); padding: 18px; }
.worker-name { font-weight: 700; font-size: 16px; margin-left: 10px; }
.verified { font-size: 11px; color: var(--brand); background: var(--brand-soft); border-radius: var(--r-pill); padding: 2px 8px; margin-left: 6px; }
.worker-meta { font-size: 13px; color: var(--muted); margin: 12px 0 10px; }
.worker-tags { min-height: 26px; }
.worker-action {
  margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border);
  color: var(--brand); font-size: 14px; font-weight: 700;
  display: flex; justify-content: space-between; align-items: center;
}
.worker-action span { font-size: 20px; }
.skeleton-card { height: 140px; }
.sk-line { height: 14px; margin-bottom: 12px; }
.sk-avatar { width: 40px; height: 40px; border-radius: 50%; }
.sk-wide { width: 70%; }
</style>
