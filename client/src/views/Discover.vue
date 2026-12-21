<template>
  <div class="page">
    <div class="card filter">
      <div class="row between">
        <span class="muted">距离范围</span>
        <BottomSelect v-model="radius" :options="radiusOptions" label="距离范围" placeholder="选择距离" />
      </div>
      <div class="muted" v-if="skill" style="margin-top:12px">当前筛选：{{ skill }}</div>
    </div>

    <div class="pc-grid">
      <div v-for="w in workers" :key="w.id" class="card worker-card">
        <div class="row between">
          <div class="worker-name">{{ w.name }}</div>
          <div class="brand">{{ w.rating }} 分</div>
        </div>
        <div class="muted" style="margin-top:6px">
          {{ w.distanceText }} · 预计 {{ w.etaMinutes }} 分钟到达 · 完成 {{ w.completedOrders }} 单
        </div>
        <div style="margin-top:12px">
          <span v-for="s in w.skills" :key="s" class="tag">{{ s }}</span>
        </div>
      </div>
    </div>

    <div class="empty" v-if="!loading && !workers.length">该范围内暂无师傅，试试发布需求让系统智能匹配</div>

    <div class="dock"><button class="btn-primary" @click="router.push('/publish')">发布需求，智能匹配</button></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import { getLocation } from '@/utils/geo';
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
</script>

<style scoped>
.filter { padding: 14px 16px; }
.filter .bs-select { min-width: 120px; }
.worker-name { font-weight: 600; font-size: 17px; }
</style>
