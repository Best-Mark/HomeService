<template>
  <div class="page">
    <div class="page-head rise">
      <div class="eyebrow">MY ORDERS</div>
      <h1 class="page-title">订单</h1>
      <p class="page-sub">每一单都安心，进度尽在掌握</p>
    </div>

    <div class="card tabs rise rise-1">
      <button
        v-for="t in tabs"
        :key="t.key"
        class="tab"
        :class="{ active: active === t.key }"
        @click="switchTab(t.key)"
      >{{ t.label }}</button>
    </div>

    <div v-if="loading" class="pc-grid">
      <div v-for="i in 3" :key="i" class="card skeleton-card">
        <div class="skeleton sk-line sk-wide"></div>
        <div class="skeleton sk-line"></div>
        <div class="skeleton sk-line sk-short"></div>
      </div>
    </div>

    <div v-else class="pc-grid">
      <div v-for="(o, i) in orders" :key="o.id" class="card order-card card-hover rise" :class="'rise-' + (i % 6)">
        <div class="row between">
          <div class="order-type">{{ o.serviceType }}</div>
          <span class="status-pill" :class="statusClass(o.status)">{{ o.statusText }}</span>
        </div>
        <div class="order-amount">¥{{ o.amount != null ? o.amount : '待定' }}</div>
        <div class="order-meta">
          <span class="meta-line">🕒 {{ o.serviceAt || '时间待定' }}</span>
          <span class="meta-line" v-if="o.address">📍 {{ o.address }}</span>
          <span class="meta-line" v-if="o.distanceText">{{ o.distanceText }} · {{ o.summary }}</span>
        </div>
        <div v-if="o.tags && o.tags.length" class="order-tags">
          <span v-for="tag in o.tags" :key="tag" class="tag">{{ tag }}</span>
        </div>

        <div class="actions" v-if="active === 'hall'">
          <button class="btn-primary small" :disabled="busyId === o.id" @click="accept(o.id)">
            {{ busyId === o.id ? '抢单中…' : '立即抢单 ›' }}
          </button>
        </div>
        <div class="actions" v-else-if="active === 'worker' && (o.status === 3 || o.status === 4)">
          <button class="btn-primary small" :disabled="busyId === o.id" @click="checkIn(o.id)">上门签到 ›</button>
        </div>
        <div class="actions" v-else-if="active === 'customer' && o.status === 6">
          <button class="btn-primary small" :disabled="busyId === o.id" @click="complete(o.id)">确认验收 ›</button>
        </div>
      </div>
    </div>

    <div v-if="!loading && !orders.length" class="empty rise-2">
      <div class="empty-icon">📋</div>
      <div class="empty-title">这里还没有订单</div>
      <div class="empty-desc">{{ active === 'hall' ? '稍后再来看看，或发布需求让师傅主动找您' : '发布一个需求，开启安心服务' }}</div>
      <button class="btn-primary" @click="router.push('/publish')">去发布需求</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import { getLocation, statusLabel } from '@/utils/geo';
import { showToast, showConfirm } from '@/utils/toast';

const router = useRouter();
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
function statusClass(status: number) {
  if (status >= 7) return 'done';
  if (status >= 3) return 'doing';
  return 'todo';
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
    showToast('抢单成功，请在接单中订单查看', 'success');
    active.value = 'worker';
    await load();
  } catch (e) {
    showToast((e as Error).message || '抢单失败', 'error');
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
    showToast('签到成功，服务开始了', 'success');
    await load();
  } catch (e) {
    showToast((e as Error).message || '签到失败', 'error');
  } finally {
    busyId.value = null;
  }
}

async function complete(id: number) {
  if (busyId.value !== null) return;
  if (!(await showConfirm('确认服务已完成并验收通过？', '确认验收', '确认完成'))) return;
  busyId.value = id;
  try {
    await api.completeOrder(id);
    showToast('验收完成，感谢您的信任', 'success');
    await load();
  } catch (e) {
    showToast((e as Error).message || '验收失败', 'error');
  } finally {
    busyId.value = null;
  }
}
</script>

<style scoped>
.page-head { margin-bottom: 12px; }
.tabs { display: flex; padding: 6px; }
.tab { flex: 1; padding: 10px 6px; border: 0; background: transparent; color: var(--muted); font-size: 14px; border-radius: 10px; transition: all var(--dur) var(--ease); }
.tab.active { background: var(--brand); color: #fff; font-weight: 700; box-shadow: var(--shadow-brand); }
.order-card { padding: 18px; }
.order-type { font-weight: 700; font-size: 16px; }
.status-pill { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: var(--r-pill); background: var(--brand-soft); color: var(--brand-dark); }
.status-pill.todo { background: var(--accent-soft); color: #b96a3d; }
.status-pill.doing { background: #eaf1fb; color: #3c6bab; }
.order-amount { font-size: 22px; font-weight: 700; color: var(--brand-dark); margin: 8px 0 4px; }
.order-meta { display: flex; flex-direction: column; }
.meta-line { font-size: 13px; color: var(--muted); margin-top: 3px; }
.order-tags { margin-top: 8px; }
.actions { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border); }
.skeleton-card { height: 130px; }
.sk-line { height: 14px; margin-bottom: 12px; }
.sk-wide { width: 60%; }
.sk-short { width: 40%; }
</style>
