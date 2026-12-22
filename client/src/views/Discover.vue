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
      <div class="field-label type-label">服务类型</div>
      <BottomSelect
        v-model="serviceTypeFilter"
        :options="serviceTypeFilterOptions"
        label="服务类型"
        placeholder="全部服务"
      />
      <div v-if="skill" class="filter-skill">当前筛选：<span class="tag">{{ skill }}</span></div>
    </div>

    <div class="section-head service-head">
      <div>
        <div class="section-title">师傅发布的服务</div>
        <div class="section-desc">师傅上架后，C 端可直接浏览并预约</div>
      </div>
    </div>
    <div v-if="serviceLoading" class="pc-grid">
      <div v-for="i in 2" :key="i" class="card skeleton-card">
        <div class="skeleton sk-line sk-wide"></div>
        <div class="skeleton sk-line"></div>
      </div>
    </div>
    <div v-else-if="serviceList.length" class="pc-grid">
      <button
        v-for="s in serviceList"
        :key="s.id"
        class="card service-card card-hover rise"
        @click="openService(s)"
      >
        <img v-if="s.coverUrl" class="service-cover" :src="s.coverUrl" :alt="s.title" />
        <div class="row between">
          <strong class="service-title">{{ s.title }}</strong>
          <span class="pill">¥{{ s.price }}</span>
        </div>
        <div class="service-meta">{{ s.serviceType }} · 预计 {{ s.durationHours }} 小时</div>
        <div class="muted">⭐ {{ s.worker?.rating || '5.0' }} · {{ s.worker?.reviewCount || 0 }} 条评价 · {{ s.worker?.name }} · 完成 {{ s.worker?.completedOrders || 0 }} 单</div>
        <div class="worker-action">查看服务并预约 <span>›</span></div>
      </button>
    </div>
    <div v-else class="service-empty">这个分类还没有师傅发布服务，可直接发布需求智能匹配</div>

    <div v-if="loading" class="pc-grid">
      <div v-for="i in 4" :key="i" class="card skeleton-card">
        <div class="skeleton sk-line sk-avatar"></div>
        <div class="skeleton sk-line sk-wide"></div>
        <div class="skeleton sk-line"></div>
      </div>
    </div>

    <div v-else class="pc-grid">
      <div
        v-for="(w, i) in workers"
        :key="w.id"
        class="card worker-card card-hover rise"
        :class="'rise-' + (i % 6)"
      >
        <button class="worker-main" @click="chooseWorker(w)">
          <div class="row between">
            <div class="row">
              <span class="avatar avatar-sm">{{ (w.name || '师').slice(0, 1) }}</span>
              <span class="worker-name">{{ w.name }}</span>
              <span class="verified">✓ 认证</span>
            </div>
            <span class="pill">⭐ {{ w.rating || '5.0' }} 分 · {{ w.reviewCount || 0 }} 评</span>
          </div>
          <div class="worker-meta">{{ w.distanceText }} · 预计 {{ w.etaMinutes }} 分钟到达 · 完成 {{ w.completedOrders }} 单</div>
          <div class="worker-tags">
            <span v-for="s in w.skills" :key="s" class="tag">{{ s }}</span>
          </div>
          <div class="worker-action">选 TA 上门 <span>›</span></div>
        </button>
        <button
          class="fav-btn"
          :class="{ on: favored[w.id] }"
          :disabled="favBusy === w.id"
          @click="toggleFav(w)"
        >{{ favored[w.id] ? '★ 已关注' : '☆ 关注' }}</button>
      </div>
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
import { api, getToken } from '@/api';
import { getLocation } from '@/utils/geo';
import { loadServiceTypes, serviceTypeOptions } from '@/utils/serviceTypes';
import { showToast } from '@/utils/toast';
import BottomSelect from '@/components/BottomSelect.vue';

const route = useRoute();
const router = useRouter();
const skill = ref((route.query.skill as string) || '');
const serviceTypeFilter = ref(skill.value);
const serviceTypeFilterOptions = ref<Array<{ value: string; label: string }>>([{ value: '', label: '全部服务' }]);
const serviceList = ref<any[]>([]);
const serviceLoading = ref(true);
const radius = ref<number>(5000);
const radiusOptions = [
  { value: 3000, label: '3km' },
  { value: 5000, label: '5km' },
  { value: 10000, label: '10km' },
];
const workers = ref<any[]>([]);
const loading = ref(true);
const favored = ref<Record<number, boolean>>({});
const favBusy = ref<number | null>(null);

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
  void loadFavStatus();
}

async function loadServices() {
  serviceLoading.value = true;
  try {
    const list = await api.publicWorkerServices(serviceTypeFilter.value || undefined, 50);
    serviceList.value = list || [];
  } catch {
    serviceList.value = [];
  } finally {
    serviceLoading.value = false;
  }
}

async function loadTypes() {
  try {
    const list = await loadServiceTypes();
    serviceTypeFilterOptions.value = [{ value: '', label: '全部服务' }, ...serviceTypeOptions(list)];
  } catch {
    serviceTypeFilterOptions.value = [{ value: '', label: '全部服务' }];
  }
}

async function loadAll() {
  await Promise.all([load(), loadServices()]);
}

onMounted(() => {
  void loadTypes().then(loadAll);
});
watch(radius, load);
watch(serviceTypeFilter, () => {
  skill.value = serviceTypeFilter.value;
  void loadAll();
});

/** 查看师傅发布的服务详情 */
function openService(s: any) {
  router.push(`/worker-service/${s.promoCode}`);
}

/** 选师傅 → 真带 workerId + 技能到发布页，下单落为指定单，不再随机抢单。 */
function chooseWorker(w: any) {
  const first = (w.skills || [])[0] || '';
  router.push({
    path: '/publish',
    query: { workerId: String(w.id), workerName: w.name || '', ...(first ? { skill: first } : {}) },
  });
}

/** 关注状态：匿名不主动拉取，避免辅助接口把访客踢去登录。 */
async function loadFavStatus() {
  if (!getToken()) return;
  for (const w of workers.value) {
    try {
      const res = await api.favoriteStatus(w.id);
      favored.value[w.id] = !!res?.favorited;
    } catch {
      // 辅助接口失败不影响主流程
    }
  }
}

/** 关注/取消：按钮 disabled + favBusy 守卫成对防重入。 */
async function toggleFav(w: any) {
  if (favBusy.value !== null) return;
  if (!getToken()) {
    showToast('请先登录后再关注师傅', 'error');
    return;
  }
  favBusy.value = w.id;
  try {
    if (favored.value[w.id]) {
      await api.unfavoriteWorker(w.id);
      favored.value[w.id] = false;
      showToast('已取消关注', 'success');
    } else {
      await api.favoriteWorker(w.id);
      favored.value[w.id] = true;
      showToast('已关注，下次可直接在「我的关注」找到 TA', 'success');
    }
  } catch (e) {
    showToast((e as Error).message || '操作失败', 'error');
  } finally {
    favBusy.value = null;
  }
}

defineExpose({ showToast });
</script>

<style scoped>
.page-head { margin-bottom: 14px; }
.filter { padding: 16px; }
.filter .bs-select { min-width: 120px; }
.filter-skill { margin-top: 12px; font-size: 13px; color: var(--text-soft); }
.worker-card { text-align: left; border: 1px solid var(--border); padding: 18px; position: relative; }
.worker-main { display: block; width: 100%; text-align: left; border: 0; background: transparent; padding: 0; }
.fav-btn { margin-top: 8px; border: 1px solid var(--border-strong); background: #fff; color: var(--text-soft); border-radius: var(--r-pill); padding: 5px 14px; font-size: 12px; }
.fav-btn.on { color: #c79000; border-color: #e8c46a; background: #fff9e8; font-weight: 700; }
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
.type-label { margin-top: 12px; margin-bottom: 6px; }
.service-head { margin-top: 18px; }
.service-card { text-align: left; border: 1px solid var(--border); padding: 16px; }
.service-cover { width: 100%; height: 110px; object-fit: cover; border-radius: var(--r-md); margin-bottom: 12px; }
.service-title { font-size: 15px; }
.service-meta { margin: 8px 0 6px; color: var(--text-soft); font-size: 13px; }
.service-empty { padding: 18px; text-align: center; color: var(--muted); font-size: 13px; background: #fff; border: 1px dashed var(--border); border-radius: var(--r-lg); }
</style>
