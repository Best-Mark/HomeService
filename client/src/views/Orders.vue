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
          <span class="meta-line" v-if="o.expiresAt && [0, 1, 2].includes(o.status)">⏳ 有效期至 {{ shortTime(o.expiresAt) }}</span>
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
        <div class="actions" v-else-if="active === 'customer' && o.status === 7">
          <button class="btn-primary small" :disabled="busyId === o.id || reviewOpen" @click="openReview(o)">去评价 ›</button>
        </div>
        <div class="actions" v-else-if="active === 'customer' && o.status === 10">
          <button class="btn-primary small" @click="republish(o)">重新发布 ›</button>
        </div>
      </div>
    </div>

    <BottomSheet v-model="reviewOpen" title="评价本次服务">
      <div v-if="reviewOrder" class="review-form">
        <p class="review-tip">你的评分会帮助其他客户选择师傅</p>
        <div class="stars">
          <button
            v-for="n in 5"
            :key="n"
            type="button"
            class="star"
            :class="{ on: n <= reviewRating }"
            @click="reviewRating = n"
          >★</button>
        </div>
        <div class="star-label">{{ reviewRating ? reviewRating + ' 分' : '请选择评分' }}</div>
        <textarea
          v-model="reviewComment"
          maxlength="500"
          rows="4"
          placeholder="说说师傅的服务（选填）"
        ></textarea>
        <div class="review-actions">
          <button type="button" class="review-cancel" @click="reviewOpen = false">取消</button>
          <button type="button" class="btn-primary small" :disabled="reviewSubmitting || !reviewRating" @click="submitReview">
            {{ reviewSubmitting ? '提交中…' : '提交评价' }}
          </button>
        </div>
      </div>
    </BottomSheet>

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
import BottomSheet from '@/components/BottomSheet.vue';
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
const reviewOpen = ref(false);
const reviewOrder = ref<any>(null);
const reviewRating = ref(0);
const reviewComment = ref('');
const reviewSubmitting = ref(false);

function decorate(o: any) {
  return { ...o, statusText: statusLabel(o.status) };
}
function decorateHall(o: any) {
  return { ...o, statusText: '待接单', tags: o.tags || [] };
}
function statusClass(status: number) {
  if (status === 10) return 'expired';
  if (status >= 7) return 'done';
  if (status >= 3) return 'doing';
  return 'todo';
}
function shortTime(value: unknown) {
  if (!value) return '';
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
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

function republish(order: any) {
  router.push({ path: '/publish', query: { serviceType: order.serviceType } });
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

function openReview(order: any) {
  if (reviewOpen.value) return;
  reviewOrder.value = order;
  reviewRating.value = 0;
  reviewComment.value = '';
  reviewOpen.value = true;
}

/** 评价提交：弹层按钮 disabled + reviewSubmitting 守卫，失败保留输入供重试。 */
async function submitReview() {
  if (reviewSubmitting.value || !reviewOrder.value || !reviewRating.value) return;
  reviewSubmitting.value = true;
  try {
    await api.rateOrder(reviewOrder.value.id, reviewRating.value, reviewComment.value);
    showToast('评价成功，感谢您的反馈', 'success');
    reviewOpen.value = false;
    reviewOrder.value = null;
    await load();
  } catch (e) {
    showToast((e as Error).message || '评价失败', 'error');
  } finally {
    reviewSubmitting.value = false;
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
.status-pill.expired { background: #f1f3f5; color: #8a9099; }
.order-amount { font-size: 22px; font-weight: 700; color: var(--brand-dark); margin: 8px 0 4px; }
.order-meta { display: flex; flex-direction: column; }
.meta-line { font-size: 13px; color: var(--muted); margin-top: 3px; }
.order-tags { margin-top: 8px; }
.actions { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border); }
.skeleton-card { height: 130px; }
.sk-line { height: 14px; margin-bottom: 12px; }
.sk-wide { width: 60%; }
.sk-short { width: 40%; }
.review-form { padding-bottom: 4px; }
.review-tip { font-size: 13px; color: var(--muted); margin: 0 0 10px; }
.stars { display: flex; gap: 10px; }
.star { border: 0; background: transparent; font-size: 32px; line-height: 1; color: #d8dbe0; padding: 0; cursor: pointer; }
.star.on { color: #f5a623; }
.star-label { font-size: 13px; color: var(--muted); margin: 8px 0 12px; }
.review-form textarea { width: 100%; box-sizing: border-box; border: 1px solid var(--border); border-radius: var(--r-md); padding: 10px; font-size: 14px; resize: none; background: #fff; color: var(--text); }
.review-actions { display: flex; justify-content: flex-end; align-items: center; gap: 12px; margin-top: 14px; }
.review-cancel { border: 0; background: transparent; color: var(--muted); font-size: 14px; }
</style>
