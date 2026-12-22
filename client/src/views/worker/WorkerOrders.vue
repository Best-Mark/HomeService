<template>
  <div class="page">
    <div class="page-head rise">
      <div class="eyebrow">MY ORDERS</div>
      <h1 class="page-title">订单处理</h1>
      <p class="page-sub">抢单、签到、完工，每一步都清清楚楚</p>
    </div>

    <div class="tabs rise">
      <button :class="{ active: tab === 'mine' }" @click="tab = 'mine'">我的订单</button>
      <button :class="{ active: tab === 'direct' }" @click="tab = 'direct'; loadDirect()">指定邀请</button>
      <button :class="{ active: tab === 'hall' }" @click="tab = 'hall'; loadHall()">抢单大厅</button>
    </div>

    <div v-if="tab === 'hall'" class="radius-row rise">
      <span class="radius-label">距离范围</span>
      <button
        v-for="r in radiusOptions"
        :key="r.value"
        :class="{ active: hallRadius === r.value }"
        @click="hallRadius = r.value; loadHall()"
      >{{ r.label }}</button>
    </div>

    <div class="card rise rise-1">
      <div class="row between">
        <div class="section-title" style="margin:0">{{ tab === 'mine' ? '接单进度' : tab === 'direct' ? '客户指定给你的需求' : '附近需求' }}</div>
        <button class="link" :disabled="loading" @click="refresh">
          {{ loading ? '刷新中…' : '刷新' }}
        </button>
      </div>

      <div v-if="loading" class="empty">正在加载订单…</div>
      <div v-else-if="!list.length" class="empty">
        {{ tab === 'mine' ? '还没有接到订单，去抢单大厅看看' : tab === 'direct' ? '暂无指定邀请' : '附近暂时没有可抢订单' }}
      </div>

      <div v-for="order in list" :key="order.id" class="order-card">
        <div class="row between">
          <div>
            <strong>{{ order.serviceType || '家政服务' }}</strong>
            <div class="muted">订单号 {{ order.orderNo }}</div>
          </div>
          <div class="tag-col">
            <span class="tag">{{ label(order.status) }}</span>
            <span v-if="tab === 'mine'" class="tag settle" :class="{ warm: order.settlementStatus === 0 || order.withdrawalBlocked }">
              {{ order.settlementStatusLabel }}
            </span>
          </div>
        </div>
        <div class="order-desc">{{ order.description || '客户已填写服务需求' }}</div>
        <div class="row between meta">
          <span>¥{{ order.amount }}</span>
          <span>{{ order.distanceText || maskAddress(order.address) }}</span>
          <span v-if="order.etaMinutes">约 {{ order.etaMinutes }} 分钟</span>
        </div>
        <div class="settle-meta">
          结算状态：{{ order.settlementStatusLabel || '待结算' }}
          <span v-if="order.settlementAmount !== null">· 结算 ¥{{ order.settlementAmount }}</span>
        </div>
        <div v-if="order.status === 6" class="muted tiny">已完工待客户验收，收入待结算。</div>
        <div class="actions">
          <template v-if="tab === 'direct'">
            <button class="act primary" :disabled="busyId === order.id" @click="directAct(order, 'confirm')">确认接单</button>
            <button class="act" :disabled="busyId === order.id" @click="directAct(order, 'reject')">无法接单</button>
          </template>
          <button v-else-if="tab === 'hall'" class="act primary" :disabled="busyId === order.id" @click="act(order, 'accept')">
            立即抢单
          </button>
          <template v-else>
            <button v-if="order.status === 3" class="act primary" :disabled="busyId === order.id" @click="act(order, 'check-in')">上门签到</button>
            <button v-if="order.status === 4" class="act primary" :disabled="busyId === order.id" @click="act(order, 'start')">开始服务</button>
            <button v-if="[4, 5].includes(order.status)" class="act warm" :disabled="busyId === order.id" @click="act(order, 'finish')">完成服务</button>
            <button v-if="order.acceptedAt || order.checkedInAt || order.startedAt || order.completedAt" class="act" @click="openRecord(order)">服务记录</button>
          </template>
        </div>
      </div>
    </div>

    <BottomSheet v-model="recordOpen" title="服务记录">
      <div v-if="recordOrder" class="timeline">
        <div v-for="item in recordTimeline" :key="item.key" class="timeline-row">
          <span class="timeline-dot"></span>
          <div>
            <strong>{{ item.label }}</strong>
            <div class="muted">{{ item.time || '未记录' }}</div>
          </div>
        </div>
        <div class="timeline-settle">
          结算状态：{{ recordOrder.settlementStatusLabel || '待结算' }}
          <span v-if="recordOrder.settlementAmount !== null">· ¥{{ recordOrder.settlementAmount }}</span>
        </div>
        <div v-if="recordOrder.settlementStatus === 0 || recordOrder.withdrawalBlocked" class="muted tiny">
          未结算收入暂不可提现，结算完成后自动进入可提现余额。
        </div>
      </div>
    </BottomSheet>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api';
import BottomSheet from '@/components/BottomSheet.vue';
import { showConfirm, showToast } from '@/utils/toast';

const tab = ref<'mine' | 'direct' | 'hall'>('mine');
const hallRadius = ref(5000);
const radiusOptions = [
  { value: 1000, label: '1km' },
  { value: 3000, label: '3km' },
  { value: 5000, label: '5km' },
  { value: 10000, label: '10km' },
  { value: 20000, label: '20km' },
];
const mine = ref<any[]>([]);
const direct = ref<any[]>([]);
const hall = ref<any[]>([]);
const loading = ref(false);
const busyId = ref<number | null>(null);
const location = ref({ lat: 0, lng: 0 });
const recordOpen = ref(false);
const recordOrder = ref<any>(null);

const list = computed(() => (tab.value === 'mine' ? mine.value : tab.value === 'direct' ? direct.value : hall.value));
const recordTimeline = computed(() => {
  const o = recordOrder.value;
  if (!o) return [];
  return [
    { key: 'created', label: '客户发布需求', time: fmt(o.createdAt) },
    { key: 'accepted', label: '师傅接单', time: fmt(o.acceptedAt) },
    { key: 'checkin', label: '上门签到', time: fmt(o.checkedInAt) },
    { key: 'start', label: '开始服务', time: fmt(o.startedAt) },
    { key: 'done', label: '完成服务', time: fmt(o.completedAt) },
    { key: 'confirmed', label: '客户确认/自动完成', time: fmt(o.confirmedAt) },
  ];
});

const LABELS: Record<number, string> = {
  0: '待支付', 1: '待派单', 2: '匹配中', 3: '待签到', 4: '已签到',
  5: '服务中', 6: '待验收', 7: '已完成', 8: '已评价', 9: '已取消', 10: '已过期',
};
function label(status: number) { return LABELS[status] || '处理中'; }
function maskAddress(address: unknown) {
  const text = String(address || '');
  if (!text || text.length <= 8) return '服务地点已隐藏';
  return `${text.slice(0, 6)}…${text.slice(-4)}`;
}
function fmt(value: unknown) {
  if (!value) return '';
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function openRecord(order: any) {
  recordOrder.value = order;
  recordOpen.value = true;
}

async function loadMine() {
  loading.value = true;
  try { mine.value = await api.workerConsoleOrders(); }
  catch (e) { showToast((e as Error).message || '订单加载失败', 'error'); }
  finally { loading.value = false; }
}

async function loadDirect() {
  loading.value = true;
  try { direct.value = await api.directInbox(); }
  catch (e) { showToast((e as Error).message || '指定邀请加载失败', 'error'); }
  finally { loading.value = false; }
}

function refresh() {
  if (tab.value === 'mine') return void loadMine();
  if (tab.value === 'direct') return void loadDirect();
  return void loadHall();
}

/** 指定单确认/拒绝：按钮 disabled + busyId 守卫成对防重入。 */
async function directAct(order: any, action: 'confirm' | 'reject') {
  if (busyId.value !== null) return;
  if (action === 'confirm') {
    const ok = await showConfirm('确认接下这单指定需求？', '确认接单', '确认接单');
    if (!ok) return;
  }
  busyId.value = order.id;
  try {
    await api.directDecision(order.id, action);
    showToast(action === 'confirm' ? '已接单，去我的订单处理' : '已拒绝，客户可继续匹配', 'success');
    await loadDirect();
    await loadMine();
  } catch (e) {
    showToast((e as Error).message || '操作失败', 'error');
  } finally {
    busyId.value = null;
  }
}

async function loadHall() {
  loading.value = true;
  try {
    if (!location.value.lat && !location.value.lng) {
      const view = await api.workerOverview();
      location.value = {
        lat: Number(view?.worker?.latitude || 0),
        lng: Number(view?.worker?.longitude || 0),
      };
    }
    hall.value = await api.hall(location.value.lat, location.value.lng, hallRadius.value);
  } catch (e) {
    showToast((e as Error).message || '抢单大厅加载失败', 'error');
  } finally { loading.value = false; }
}

async function act(order: any, action: 'accept' | 'check-in' | 'start' | 'finish') {
  if (busyId.value !== null) return;
  if (action === 'check-in' && (!location.value.lat || !location.value.lng)) {
    showToast('请先在师傅资料中上报当前位置', 'error');
    return;
  }
  if (action === 'finish') {
    const ok = await showConfirm('确认服务已完成？订单进入待验收，客户确认或超时后结算收入。', '完成服务', '确认完工');
    if (!ok) return;
  }
  busyId.value = order.id;
  try {
    if (action === 'accept') await api.workerGrab(order.id);
    if (action === 'check-in') await api.workerCheckInOrder(order.id, location.value.lat, location.value.lng);
    if (action === 'start') await api.workerStartOrder(order.id);
    if (action === 'finish') await api.workerFinishOrder(order.id);
    showToast(action === 'finish' ? '已完工，等待客户验收或自动确认' : '操作成功', 'success');
    await loadMine();
    await loadHall();
  } catch (e) {
    showToast((e as Error).message || '操作失败，请重试', 'error');
  } finally {
    busyId.value = null;
  }
}

onMounted(loadMine);
</script>

<style scoped>
.tabs { display: flex; gap: 8px; margin-bottom: 12px; }
.tabs button { flex: 1; border: 1px solid var(--border); background: #fff; border-radius: var(--r-pill); padding: 9px; color: var(--muted); font-weight: 600; }
.tabs button.active { background: var(--brand); border-color: var(--brand); color: #fff; }
.radius-row { display: flex; align-items: center; gap: 6px; margin-bottom: 10px; overflow-x: auto; }
.radius-label { flex: 0 0 auto; font-size: 12px; color: var(--muted); }
.radius-row button { flex: 0 0 auto; border: 1px solid var(--border); background: #fff; color: var(--text-soft); border-radius: var(--r-pill); padding: 5px 10px; font-size: 12px; }
.radius-row button.active { border-color: var(--brand); background: var(--brand-soft); color: var(--brand-dark); font-weight: 700; }
.link { border: 0; background: transparent; color: var(--brand); font-size: 13px; }
.order-card { padding: 14px 0; border-top: 1px solid var(--border); }
.order-card:first-of-type { border-top: 0; }
.order-desc { font-size: 13px; color: var(--text-soft); margin: 8px 0; }
.meta { font-size: 12px; color: var(--muted); }
.actions { margin-top: 10px; display: flex; gap: 8px; }
.act { flex: 1; border-radius: var(--r-md); padding: 9px; font-weight: 600; border: 1px solid var(--border-strong); background: #fff; color: var(--text); }
.act.primary { background: var(--brand); border-color: var(--brand); color: #fff; }
.act.warm { background: var(--accent-soft); border-color: #f1d9c6; color: #b96a3d; }
.act:disabled { opacity: 0.6; }
.tag-col { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.tag.settle { background: var(--brand-soft); color: var(--brand-dark); }
.tag.settle.warm { background: #fff3df; color: #a86a20; }
.settle-meta { margin-top: 6px; font-size: 12px; color: var(--muted); }
.timeline { padding: 4px 0; }
.timeline-row { display: flex; gap: 12px; padding: 10px 0 10px 2px; border-left: 1px solid var(--border); margin-left: 5px; }
.timeline-row:last-of-type { border-left-color: transparent; }
.timeline-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--brand); margin-left: -7px; margin-top: 4px; flex: 0 0 auto; }
.timeline-row strong { font-size: 14px; }
.timeline-settle { margin-top: 12px; padding: 12px; background: var(--brand-wash); border-radius: var(--r-md); color: var(--brand-dark); font-weight: 600; }
</style>
