<template>
  <div class="page">
    <div class="page-head rise">
      <div class="eyebrow">WORKER STATION</div>
      <h1 class="page-title">你好，{{ worker?.realName || '师傅' }}</h1>
      <p class="page-sub">今天也把每一份服务做好，收入自然稳稳增长</p>
    </div>

    <section v-if="!worker" class="card rise rise-1">
      <div class="section-title" style="margin:0">成为认证师傅</div>
      <p class="muted">凭结业证书码开通接单、推广与提现能力。</p>
      <div class="field-label">手机号</div>
      <input v-model="form.phone" class="input" maxlength="11" placeholder="注册手机号" />
      <div class="field-label">结业证书码</div>
      <input v-model="form.certificateCode" class="input" placeholder="HT-XXXX-XXXX-XXXX" />
      <div class="field-label">姓名</div>
      <input v-model="form.realName" class="input" placeholder="真实姓名" />
      <div class="field-label">擅长技能</div>
      <input v-model="form.skills" class="input" placeholder="日常保洁,深度保洁" />
      <button class="btn-primary" style="margin-top:18px" :disabled="busy" @click="register">
        {{ busy ? '正在提交…' : '提交认证，开启师傅端 ›' }}
      </button>
    </section>

    <template v-else>
      <section class="hero-card rise rise-1">
        <div class="row between">
          <div>
            <div class="hero-label">可提现收入</div>
            <div class="hero-amount">¥ {{ data?.wallet?.available || '0.00' }}</div>
            <div class="hero-note">累计结算 ¥{{ data?.wallet?.earned || '0.00' }} · 待结算 ¥{{ data?.wallet?.unsettled || '0.00' }} · 待审核 ¥{{ data?.wallet?.pending || '0.00' }}</div>
          </div>
          <RouterLink to="/worker/withdraw" class="hero-btn">去提现 ›</RouterLink>
        </div>
      </section>

      <section class="stats rise rise-2">
        <div class="stat"><strong>{{ data?.counts?.ongoing || 0 }}</strong><span>进行中</span></div>
        <div class="stat"><strong>{{ data?.counts?.toCheckIn || 0 }}</strong><span>待签到</span></div>
        <div class="stat"><strong>{{ data?.counts?.completed || 0 }}</strong><span>已完成</span></div>
        <div class="stat"><strong>{{ data?.serviceCount || 0 }}</strong><span>推广服务</span></div>
      </section>

      <section class="card rise rise-3">
        <div class="section-head" style="margin-top:0">
          <div>
            <div class="section-title">常用操作</div>
            <div class="section-desc">高频动作一步到位</div>
          </div>
          <span class="pill">{{ worker.status === 1 ? '接单中' : '休息中' }}</span>
        </div>
        <div class="quick-grid">
          <RouterLink to="/worker/orders" class="quick"><span>🧾</span>我的订单</RouterLink>
          <RouterLink to="/worker/services" class="quick"><span>📣</span>推广服务</RouterLink>
          <RouterLink to="/worker/withdraw" class="quick"><span>💰</span>收入提现</RouterLink>
          <RouterLink to="/worker/profile" class="quick"><span>🛠</span>资料设置</RouterLink>
        </div>
        <button class="status-btn" :disabled="busy" @click="toggleStatus">
          {{ busy ? '正在切换…' : worker.status === 1 ? '暂停接单，休息一下' : '开始接单，迎接新订单' }}
        </button>
      </section>

      <section class="card rise rise-4">
        <div class="section-head" style="margin-top:0">
          <div>
            <div class="section-title">最近订单</div>
            <div class="section-desc">从接单到完工，进度一目了然</div>
          </div>
          <RouterLink to="/worker/orders" class="section-more">全部 ›</RouterLink>
        </div>
        <div v-if="!recent.length" class="empty">暂无订单，去订单页看看抢单大厅吧</div>
        <div v-for="order in recent" :key="order.id" class="order-row">
          <div class="row between">
            <strong>{{ order.serviceType }}</strong>
            <span class="tag">{{ label(order.status) }}</span>
          </div>
          <div class="muted">订单号 {{ order.orderNo }} · ¥{{ order.amount }}</div>
          <div class="muted tiny">结算：{{ order.settlementStatusLabel || '待结算' }}</div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { api } from '@/api';
import { showToast } from '@/utils/toast';

const worker = ref<any>(null);
const data = ref<any>(null);
const busy = ref(false);
const form = reactive({ phone: '', certificateCode: '', realName: '', skills: '' });

const recent = computed(() => data.value?.recentOrders || []);

const LABELS: Record<number, string> = {
  0: '待支付', 1: '待派单', 2: '匹配中', 3: '待签到', 4: '已签到',
  5: '服务中', 6: '待验收', 7: '已完成', 8: '已评价', 9: '已取消', 10: '已过期',
};
function label(status: number) { return LABELS[status] || '处理中'; }

async function load() {
  try {
    data.value = await api.workerOverview();
    worker.value = data.value.worker;
  } catch {
    worker.value = null;
  }
}

onMounted(load);

async function register() {
  if (busy.value) return;
  if (!/^1\d{10}$/.test(form.phone)) return showToast('请输入正确手机号', 'error');
  if (!form.certificateCode.trim()) return showToast('请输入结业证书码', 'error');
  busy.value = true;
  try {
    worker.value = await api.registerWorker({
      certificateCode: form.certificateCode.trim().toUpperCase(),
      phone: form.phone,
      realName: form.realName,
      skills: form.skills.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
    });
    showToast('认证提交成功，开始接单吧', 'success');
    await load();
  } catch (e) {
    showToast((e as Error).message || '认证失败', 'error');
  } finally {
    busy.value = false;
  }
}

async function toggleStatus() {
  if (busy.value) return;
  busy.value = true;
  try {
    await api.setWorkerStatus(worker.value.status === 1 ? 2 : 1);
    showToast('接单状态已更新', 'success');
    await load();
  } catch (e) {
    showToast((e as Error).message || '状态更新失败', 'error');
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.page-head { margin-bottom: 14px; }
.hero-card { border-radius: var(--r-lg); background: linear-gradient(135deg, #f2f9f6, #fff); border: 1px solid #d8ece4; padding: 20px; box-shadow: var(--shadow-1); }
.hero-label { font-size: 12px; color: var(--brand-dark); }
.hero-amount { font-size: 32px; font-weight: 700; color: var(--brand-dark); line-height: 1.3; }
.hero-note { font-size: 12px; color: var(--muted); }
.hero-btn { background: var(--brand); color: #fff; text-decoration: none; padding: 9px 14px; border-radius: var(--r-pill); font-size: 13px; font-weight: 600; }
.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 14px 0; }
.stat { background: var(--card); border: 1px solid var(--border); border-radius: var(--r-md); padding: 12px 4px; text-align: center; }
.stat strong { display: block; font-size: 20px; color: var(--brand-dark); }
.stat span { font-size: 11px; color: var(--muted); }
.quick-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.quick { display: flex; align-items: center; gap: 8px; background: var(--brand-wash); border: 1px solid #e2efe9; border-radius: var(--r-md); padding: 13px; text-decoration: none; color: var(--text); font-size: 14px; font-weight: 600; transition: transform var(--dur) var(--ease); }
.quick:active { transform: scale(0.97); }
.quick span { font-size: 19px; }
.status-btn { width: 100%; margin-top: 12px; border: 1px solid var(--border-strong); background: #fff; color: var(--brand-dark); border-radius: var(--r-md); padding: 11px; font-weight: 600; }
.order-row { padding: 12px 0; border-top: 1px solid var(--border); }
.field-label { margin-top: 12px; font-size: 13px; color: var(--muted); }
</style>
