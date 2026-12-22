<template>
  <div class="page">
    <!-- 首屏：温馨问候 + 品牌承诺 + 双入口 -->
    <section class="hero rise">
      <div class="hero-glow hero-glow-a"></div>
      <div class="hero-glow hero-glow-b"></div>
      <div class="hero-inner">
        <div class="hero-eyebrow">HOME SERVICE · 安心到家</div>
        <h1 class="hero-title">{{ greeting }}，{{ site.info.title }}</h1>
        <p class="hero-sub">持证上岗 · 就近匹配 · 平台托管</p>
        <div class="hero-loc">
          <span class="loc-dot"></span>{{ locationText }}
        </div>
        <div class="hero-actions">
          <button class="hero-cta" @click="router.push('/publish')">
            <span>✦</span> 一键发布需求
            <span class="cta-arrow">›</span>
          </button>
          <button class="hero-secondary" @click="router.push('/discover')">先看看师傅</button>
        </div>
      </div>
    </section>

    <!-- 信任数据：小平台感 -->
    <div class="trust-row rise rise-1">
      <div class="trust-item"><strong>100%</strong><span>持证师傅</span></div>
      <div class="trust-item"><strong>30s</strong><span>智能匹配</span></div>
      <div class="trust-item"><strong>无忧</strong><span>平台托管</span></div>
    </div>

    <div class="section-head">
      <div>
        <div class="section-title">服务分类</div>
        <div class="section-desc">选一个方向，附近师傅马上到</div>
      </div>
      <RouterLink to="/discover" class="section-more">全部服务 ›</RouterLink>
    </div>
    <div class="pc-grid-3 service-grid">
      <button
        v-for="(s, i) in services"
        :key="s.key"
        class="service-item card card-hover rise"
        :class="['rise-' + (i + 1)]"
        @click="goDiscover(s.key)"
      >
        <span class="service-icon" :class="'tone-' + (i % 3)">{{ s.icon }}</span>
        <span class="service-name">{{ s.key }}</span>
        <span class="muted">{{ s.desc }}</span>
        <span class="service-arrow">›</span>
      </button>
    </div>

    <div class="section-head">
      <div>
        <div class="section-title">附近师傅</div>
        <div class="section-desc">已为您筛选认证师傅</div>
      </div>
      <RouterLink to="/discover" class="section-more">查看全部 ›</RouterLink>
    </div>
    <div v-if="nearby.length" class="card worker-list">
      <button v-for="w in nearby" :key="w.id" class="row between worker-row" @click="goDiscover(w.skills?.[0] || '')">
        <span class="avatar avatar-sm">{{ (w.name || '师').slice(0, 1) }}</span>
        <span class="worker-main">
          <span class="worker-name">{{ w.name }}</span>
          <span class="muted">{{ w.distanceText }} · ⭐ {{ w.rating || '5.0' }} · {{ w.reviewCount || 0 }} 条评价</span>
        </span>
        <span class="worker-tags">
          <span v-for="s in (w.skills || []).slice(0, 2)" :key="s" class="tag">{{ s }}</span>
          <span class="worker-go">›</span>
        </span>
      </button>
    </div>
    <div v-else class="empty rise-2">
      <div class="empty-icon">🏡</div>
      <div class="empty-title">附近师傅正在赶来</div>
      <div class="empty-desc">发布需求，系统为您智能匹配最合适的师傅</div>
      <button class="btn-primary" @click="router.push('/publish')">发布需求，立即匹配</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useSiteStore } from '@/stores/site';
import { api } from '@/api';
import { getLocation } from '@/utils/geo';
import { loadServiceTypes, type ServiceTypeItem } from '@/utils/serviceTypes';

const router = useRouter();
const site = useSiteStore();
const services = ref<ServiceTypeItem[]>([]);
const nearby = ref<any[]>([]);
const locationText = ref('正在获取位置…');
const greeting = computed(() => {
  const h = new Date().getHours();
  if (h < 11) return '早上好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
});

onMounted(async () => {
  try {
    const list = await loadServiceTypes();
    services.value = list.slice(0, 12);
  } catch {
    services.value = [];
  }
  try {
    const loc = await getLocation();
    locationText.value = '已获取位置，为您推荐附近师傅';
    const list = await api.nearbyWorkers(loc.lat, loc.lng, 5000);
    nearby.value = (list || []).slice(0, 5);
  } catch (e) {
    locationText.value = '未开启定位，发布需求仍可智能匹配';
  }
});

function goDiscover(skill: string) {
  router.push({ path: '/discover', query: skill ? { skill } : {} });
}
</script>

<style scoped>
.hero {
  position: relative;
  overflow: hidden;
  margin-bottom: 18px;
  padding: 0;
  border: 0;
  background: linear-gradient(125deg, #1b9277 0%, #14745d 62%, #0f6552 100%);
  color: #fff;
  box-shadow: 0 12px 30px rgba(20, 116, 93, 0.22);
}
.hero-glow { position: absolute; border-radius: 50%; background: rgba(255, 255, 255, 0.09); }
.hero-glow-a { width: 220px; height: 220px; right: -60px; top: -80px; animation: breathe 5s ease-in-out infinite; }
.hero-glow-b { width: 150px; height: 150px; right: 60px; bottom: -90px; animation: float 6s ease-in-out infinite; }
.hero-inner { position: relative; padding: 28px 22px 24px; }
.hero-eyebrow { font-size: 10px; letter-spacing: 2.4px; opacity: 0.75; font-weight: 700; }
.hero-title { font-size: 25px; font-weight: 700; margin: 8px 0 2px; letter-spacing: 0.5px; }
.hero-sub { font-size: 14px; opacity: 0.9; margin: 0; }
.hero-loc { display: inline-flex; align-items: center; font-size: 12px; opacity: 0.87; margin-top: 14px; }
.loc-dot { width: 6px; height: 6px; border-radius: 50%; background: #a8e6cf; margin-right: 6px; box-shadow: 0 0 0 3px rgba(168, 230, 207, 0.2); }
.hero-actions { display: flex; align-items: center; margin-top: 20px; }
.hero-cta {
  min-height: 44px; padding: 0 18px; border: 0; border-radius: var(--r-pill);
  background: #fff; color: var(--brand-dark); font-weight: 700; font-size: 14px;
  display: inline-flex; align-items: center; gap: 6px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12);
  transition: transform var(--dur) var(--ease), box-shadow var(--dur) var(--ease);
}
.hero-cta:active { transform: scale(0.96); }
.hero-cta .cta-arrow { font-size: 20px; line-height: 1; margin-left: 2px; }
.hero-secondary {
  min-height: 44px; padding: 0 16px; margin-left: 10px;
  border: 1px solid rgba(255, 255, 255, 0.45); border-radius: var(--r-pill);
  background: rgba(255, 255, 255, 0.08); color: #fff; font-size: 14px;
}
.trust-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 6px; }
.trust-item {
  background: #fff; border: 1px solid var(--border); border-radius: var(--r-md);
  padding: 12px 4px; text-align: center; box-shadow: var(--shadow-1);
}
.trust-item strong { display: block; font-size: 17px; color: var(--brand-dark); }
.trust-item span { font-size: 11px; color: var(--muted); }
.service-grid { gap: 12px; }
@media (max-width: 1023px), (pointer: coarse) {
  .service-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
}
.service-item {
  position: relative; text-align: left; cursor: pointer; margin: 0; padding: 18px 16px 20px;
  display: flex; flex-direction: column; align-items: flex-start;
}
.service-icon {
  width: 46px; height: 46px; border-radius: 14px;
  display: flex; align-items: center; justify-content: center; font-size: 24px; margin-bottom: 12px;
}
.tone-0 { background: var(--brand-soft); }
.tone-1 { background: var(--accent-soft); }
.tone-2 { background: #eef2fb; }
.service-name { font-weight: 700; font-size: 15px; margin-bottom: 3px; }
.service-item .muted { font-size: 12px; }
.service-arrow { position: absolute; right: 14px; top: 16px; color: var(--border-strong); font-size: 20px; transition: color var(--dur) var(--ease), transform var(--dur) var(--ease); }
.service-item:hover .service-arrow { color: var(--brand); transform: translateX(3px); }
.worker-list { padding: 6px 16px; }
.worker-row { width: 100%; border: 0; background: transparent; padding: 12px 0; border-bottom: 1px solid var(--border); text-align: left; }
.worker-row:last-child { border-bottom: 0; }
.worker-main { flex: 1; margin-left: 12px; display: flex; flex-direction: column; }
.worker-name { font-weight: 700; font-size: 15px; }
.worker-tags { text-align: right; }
.worker-go { color: var(--brand); font-size: 20px; }
</style>
