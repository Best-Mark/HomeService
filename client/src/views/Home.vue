<template>
  <div class="page">
    <div class="hero card">
      <div class="hero-title">{{ site.info.title }}</div>
      <div class="hero-sub">持证上岗 · 就近匹配 · 平台托管</div>
      <div class="hero-loc">{{ locationText }}</div>
    </div>

    <div class="section-title">服务分类</div>
    <div class="pc-grid-3 service-grid">
      <button
        v-for="s in services"
        :key="s.key"
        class="service-item card"
        @click="goDiscover(s.key)"
      >
        <div class="service-icon">{{ s.icon }}</div>
        <div class="service-name">{{ s.key }}</div>
        <div class="muted">{{ s.desc }}</div>
      </button>
    </div>

    <div class="section-title">附近师傅</div>
    <div class="card" v-if="nearby.length">
      <div v-for="w in nearby" :key="w.id" class="row between worker-row">
        <div>
          <div class="worker-name">{{ w.name }}</div>
          <div class="muted">{{ w.distanceText }} · 评分 {{ w.rating }}</div>
        </div>
        <div>
          <span v-for="s in w.skills" :key="s" class="tag">{{ s }}</span>
        </div>
      </div>
    </div>
    <div class="empty" v-else>附近暂无师傅，发布需求帮您智能匹配</div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useSiteStore } from '@/stores/site';
import { api } from '@/api';
import { getLocation } from '@/utils/geo';

const router = useRouter();
const site = useSiteStore();
const services = [
  { key: '日常保洁', icon: '🧹', desc: '按小时计费·专业培训' },
  { key: '深度保洁', icon: '✨', desc: '角落除尘·除螨' },
  { key: '开荒保洁', icon: '🏠', desc: '新居开荒·团队作业' },
  { key: '家电清洗', icon: '🔧', desc: '空调/油烟机清洗' },
  { key: '月嫂育儿', icon: '👶', desc: '持证上岗·可查证书' },
  { key: '老人陪护', icon: '🤝', desc: '耐心细致·实名认证' },
];
const nearby = ref<any[]>([]);
const locationText = ref('定位中…');

onMounted(async () => {
  try {
    const loc = await getLocation();
    locationText.value = '已获取位置';
    const list = await api.nearbyWorkers(loc.lat, loc.lng, 5000);
    nearby.value = (list || []).slice(0, 5);
  } catch (e) {
    locationText.value = '未开启定位，发布需求仍可智能匹配';
  }
});

function goDiscover(skill: string) {
  router.push({ path: '/discover', query: { skill } });
}
</script>

<style scoped>
.hero {
  background: linear-gradient(135deg, #1a9c7a, #14805f);
  color: #fff;
}
.hero-title { font-size: 26px; font-weight: 700; }
.hero-sub { font-size: 14px; opacity: 0.9; margin-top: 4px; }
.hero-loc { font-size: 13px; opacity: 0.85; margin-top: 10px; }
.service-grid { gap: 12px; }
.service-item {
  text-align: center;
  cursor: pointer;
  border: 0;
  margin: 0;
  padding: 18px 8px;
}
.service-icon { font-size: 30px; }
.service-name { font-weight: 600; margin: 6px 0 2px; }
.service-item .muted { font-size: 12px; }
.worker-row { padding: 12px 0; border-bottom: 1px solid var(--border); }
.worker-row:last-child { border-bottom: 0; }
.worker-name { font-weight: 600; }
</style>
