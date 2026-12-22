<template>
  <div class="page">
    <div class="page-head rise">
      <div class="eyebrow">MY ORDERS</div>
      <h1 class="page-title">订单</h1>
      <p class="page-sub">每一单都安心，进度尽在掌握</p>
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

        <div v-if="o.directState === 1" class="decision-note">已指定师傅，等待 TA 确认接单</div>
        <div v-if="o.directState === 2" class="decision-box">
          <div class="decision-title">师傅暂时无法接单</div>
          <div class="muted tiny">你可以继续匹配其他师傅，或按原需求重新发布；{{ shortTime(o.decisionDeadline) }} 前不做选择将自动取消并退款。</div>
          <div class="decision-actions">
            <button class="btn-primary small" :disabled="busyId === o.id" @click="openDecision(o)">继续撮合 / 重新发布 ›</button>
          </div>
        </div>

        <div class="actions" v-if="o.status === 6">
          <button class="btn-primary small" :disabled="busyId === o.id" @click="complete(o.id)">确认验收 ›</button>
        </div>
        <div class="actions" v-else-if="o.status === 7">
          <button class="btn-primary small" :disabled="busyId === o.id || reviewOpen" @click="openReview(o)">去评价 ›</button>
        </div>
        <div class="actions" v-else-if="o.status === 10">
          <button class="btn-primary small" @click="republish(o)">重新发布 ›</button>
        </div>
      </div>
    </div>

    <BottomSheet v-model="decisionOpen" title="师傅无法接单，接下来怎么办？">
      <div class="decision-form">
        <p class="decision-tip">原需求已为你保留，不用重新填写。</p>
        <button class="decision-opt" :disabled="decisionBusy" @click="doDecision('rematch')">
          <strong>继续撮合</strong><small>重新匹配其他师傅，需求有效期重置</small>
        </button>
        <button class="decision-opt" :disabled="decisionBusy" @click="doDecision('republish')">
          <strong>重新发布</strong><small>按原需求新建一单，不重复扣款</small>
        </button>
        <p class="muted tiny">若不做选择，超时后本单自动取消并原路退款。</p>
      </div>
    </BottomSheet>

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
      <div class="empty-desc">发布一个需求，开启安心服务</div>
      <button class="btn-primary" @click="router.push('/publish')">去发布需求</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import BottomSheet from '@/components/BottomSheet.vue';
import { statusLabel } from '@/utils/geo';
import { showToast, showConfirm } from '@/utils/toast';

const router = useRouter();
const orders = ref<any[]>([]);
const loading = ref(true);
const busyId = ref<number | null>(null);
const reviewOpen = ref(false);
const reviewOrder = ref<any>(null);
const reviewRating = ref(0);
const reviewComment = ref('');
const reviewSubmitting = ref(false);

const decisionOpen = ref(false);
const decisionOrder = ref<any>(null);
const decisionBusy = ref(false);

function decorate(o: any) {
  return { ...o, statusText: statusLabel(o.status) };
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
    orders.value = (await api.myOrders() || []).map(decorate);
  } catch {
    orders.value = [];
  } finally {
    loading.value = false;
  }
}

onMounted(load);

function republish(order: any) {
  router.push({ path: '/publish', query: { serviceType: order.serviceType } });
}

function openDecision(order: any) {
  if (decisionOpen.value) return;
  decisionOrder.value = order;
  decisionOpen.value = true;
}

/** 决策：弹层按钮 disabled + decisionBusy 守卫成对防重入。 */
async function doDecision(action: 'rematch' | 'republish') {
  if (decisionBusy.value || !decisionOrder.value) return;
  decisionBusy.value = true;
  try {
    const res = await api.decideOrder(decisionOrder.value.id, action);
    showToast(action === 'rematch' ? '已继续为您匹配师傅' : '已按原需求重新发布', 'success');
    decisionOpen.value = false;
    decisionOrder.value = null;
    await load();
    if (action === 'republish' && res?.order) router.push('/orders');
  } catch (e) {
    showToast((e as Error).message || '操作失败', 'error');
  } finally {
    decisionBusy.value = false;
  }
}

/** 验收按钮成对防重入：disabled + busyId 守卫。 */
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
.decision-note { margin-top: 12px; padding: 10px 12px; border-radius: var(--r-md); background: #fff8e8; color: #a06d10; font-size: 13px; }
.decision-box { margin-top: 12px; padding: 12px; border-radius: var(--r-md); background: #fff8e8; border: 1px solid #f0dca0; }
.decision-title { font-weight: 700; color: #a06d10; margin-bottom: 4px; }
.decision-actions { margin-top: 10px; }
.decision-form { padding-bottom: 4px; }
.decision-tip { font-size: 13px; color: var(--muted); margin: 0 0 12px; }
.decision-opt { display: block; width: 100%; text-align: left; border: 1px solid var(--border); border-radius: var(--r-md); background: #fff; padding: 12px; margin-bottom: 10px; }
.decision-opt strong { display: block; font-size: 14px; color: var(--brand-dark); }
.decision-opt small { display: block; font-size: 12px; color: var(--muted); margin-top: 2px; }
</style>
