<template>
  <div class="page">
    <div class="card tabs">
      <button
        v-for="t in tabs"
        :key="t.key"
        class="tab"
        :class="{ active: active === t.key }"
        @click="switchTab(t.key)"
      >{{ t.label }}</button>
    </div>

    <div class="pc-grid">
      <div v-for="o in orders" :key="o.id" class="card order-card">
        <div class="row between">
          <div class="order-type">{{ o.serviceType }}</div>
          <div class="brand">{{ o.statusText }}</div>
        </div>
        <div class="muted" style="margin-top:6px">
          {{ o.amount != null ? '¥' + o.amount : '' }} · {{ o.serviceAt || '时间待定' }}
        </div>
        <div class="muted" v-if="o.address">{{ o.address }}</div>
        <div class="muted" v-if="o.distanceText">{{ o.distanceText }} · {{ o.summary }}</div>
        <div style="margin-top:8px" v-if="o.tags && o.tags.length">
          <span v-for="tag in o.tags" :key="tag" class="tag">{{ tag }}</span>
        </div>

        <div class="actions" v-if="active === 'hall'">
          <button class="btn-primary small" :disabled="busyId === o.id" @click="accept(o.id)">
            {{ busyId === o.id ? '抢单中…' : '立即抢单' }}
          </button>
        </div>
        <div class="actions" v-else-if="active === 'worker' && (o.status === 3 || o.status === 4)">
          <button class="btn-primary small" :disabled="busyId === o.id" @click="checkIn(o.id)">上门签到</button>
        </div>
        <div class="actions" v-else-if="active === 'customer' && o.status === 6">
          <button class="btn-primary small" :disabled="busyId === o.id" @click="complete(o.id)">确认验收</button>
        </div>
      </div>
    </div>

    <div class="empty" v-if="!loading && !orders.length">暂无订单</div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { api } from '@/api';
import { getLocation, statusLabel } from '@/utils/geo';

const tabs = [
  { key: 'customer', label: '我下的单' },
  { key: 'worker', label: '我接的单' },
  { key: 'hall', label: '抢单大厅' },
];
const active = ref('customer');
const orders = ref<any[]>([]);
const loading = ref(true);
const busyId = ref<number | null>(null);

function decorate(o: any) {
  return { ...o, statusText: statusLabel(o.status) };
}
function decorateHall(o: any) {
  return { ...o, statusText: '待接单', tags: o.tags || [] };
}

async function load() {
  loading.value = true;
  try {
    if (active.value === 'customer') {
      orders.value = (await api.myOrders() || []).map(decorate);
    } else if (active.value === 'worker') {
      orders.value = (await api.workerOrders() || []).map(decorate);
    } else {
      const loc = await getLocation();
      orders.value = (await api.hall(loc.lat, loc.lng, 5000) || []).map(decorateHall);
    }
  } catch {
    orders.value = [];
  } finally {
    loading.value = false;
  }
}

onMounted(load);

function switchTab(key: string) {
  active.value = key;
  load();
}

/** 所有操作按钮成对防重入：disabled + busyId 守卫。 */
async function accept(id: number) {
  if (busyId.value !== null) return;
  busyId.value = id;
  try {
    await api.acceptOrder(id);
    alert('抢单成功');
    active.value = 'worker';
    await load();
  } catch (e) {
    alert((e as Error).message || '抢单失败');
  } finally {
    busyId.value = null;
  }
}

async function checkIn(id: number) {
  if (busyId.value !== null) return;
  busyId.value = id;
  try {
    const loc = await getLocation();
    await api.checkIn(id, loc.lat, loc.lng);
    alert('签到成功');
    await load();
  } catch (e) {
    alert((e as Error).message || '签到失败');
  } finally {
    busyId.value = null;
  }
}

async function complete(id: number) {
  if (busyId.value !== null) return;
  if (!confirm('确认服务已完成并验收通过？')) return;
  busyId.value = id;
  try {
    await api.completeOrder(id);
    alert('验收完成');
    await load();
  } catch (e) {
    alert((e as Error).message || '验收失败');
  } finally {
    busyId.value = null;
  }
}
</script>

<style scoped>
.tabs { display: flex; padding: 6px; }
.tab { flex: 1; padding: 10px; border: 0; background: transparent; color: var(--muted); font-size: 14px; cursor: pointer; border-radius: 8px; }
.tab.active { background: var(--brand); color: #fff; font-weight: 600; }
.order-type { font-weight: 600; font-size: 16px; }
.actions { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border); }
.btn-primary.small { height: 36px; line-height: 36px; font-size: 14px; }
</style>
