<template>
  <div class="page">
    <div class="page-head rise">
      <div class="eyebrow">WORKER PROFILE</div>
      <h1 class="page-title">师傅资料</h1>
      <p class="page-sub">资料越完整，客户越信任</p>
    </div>

    <section class="card rise rise-1">
      <div class="row between">
        <div class="row">
          <span class="avatar">{{ (worker?.realName || '师').slice(0, 1) }}</span>
          <div style="margin-left:12px">
            <strong>{{ worker?.realName || '未认证师傅' }}</strong>
            <div class="muted">证书 {{ worker?.certificateCode || '—' }}</div>
          </div>
        </div>
        <span class="pill">{{ worker?.status === 1 ? '接单中' : '休息中' }}</span>
      </div>
      <div class="stats">
        <div><strong>{{ worker?.rating || '5.00' }}</strong><span>评分</span></div>
        <div><strong>{{ worker?.completedOrders || 0 }}</strong><span>完成单</span></div>
        <div><strong>{{ worker?.etaMinutes || 20 }}</strong><span>预计到达</span></div>
      </div>
      <div class="skills">
        <span v-for="s in worker?.skills || []" :key="s" class="tag">{{ s }}</span>
        <span v-if="!worker?.skills?.length" class="muted">尚未填写擅长技能</span>
      </div>
    </section>

    <section class="card rise rise-2">
      <div class="section-title">编辑资料</div>
      <div class="field-label">真实姓名</div>
      <input v-model="form.realName" class="input" placeholder="真实姓名" />
      <div class="field-label">擅长技能（逗号分隔）</div>
      <input v-model="form.skills" class="input" placeholder="日常保洁,深度保洁" />
      <button class="btn-primary" style="margin-top:14px" :disabled="busy" @click="save">保存资料</button>
    </section>

    <section class="card rise rise-3">
      <div class="section-title">常用操作</div>
      <button class="op" :disabled="busy" @click="toggleStatus">
        <span>🔄</span><div><strong>{{ worker?.status === 1 ? '暂停接单' : '开始接单' }}</strong><small>随时切换工作状态</small></div><em>›</em>
      </button>
      <button class="op" :disabled="busy" @click="reportLocation">
        <span>📍</span><div><strong>上报当前位置</strong><small>用于抢单距离与上门签到</small></div><em>›</em>
      </button>
      <RouterLink to="/worker/withdraw" class="op">
        <span>💰</span><div><strong>收入与提现</strong><small>查看可提现余额与记录</small></div><em>›</em>
      </RouterLink>
      <RouterLink to="/" class="op">
        <span>🏠</span><div><strong>返回客户版</strong><small>切换回下单与订单查看</small></div><em>›</em>
      </RouterLink>
      <button class="op logout" @click="logout">
        <span>↪</span><div><strong>退出登录</strong><small>退出当前师傅账号</small></div><em>›</em>
      </button>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api, clearToken } from '@/api';
import { showConfirm, showToast } from '@/utils/toast';

const router = useRouter();
const worker = ref<any>(null);
const busy = ref(false);
const form = reactive({ realName: '', skills: '' });

async function load() {
  try {
    const view = await api.workerOverview();
    worker.value = view.worker;
    form.realName = view.worker?.realName || '';
    form.skills = (view.worker?.skills || []).join(',');
  } catch (e) {
    showToast((e as Error).message || '资料加载失败', 'error');
  }
}
onMounted(load);

async function save() {
  if (busy.value) return;
  busy.value = true;
  try {
    await api.updateWorkerProfile({
      realName: form.realName.trim(),
      skills: form.skills.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
    });
    showToast('资料已保存', 'success');
    await load();
  } catch (e) {
    showToast((e as Error).message || '保存失败', 'error');
  } finally { busy.value = false; }
}

async function toggleStatus() {
  if (busy.value) return;
  busy.value = true;
  try {
    await api.setWorkerStatus(worker.value.status === 1 ? 2 : 1);
    showToast('接单状态已更新', 'success');
    await load();
  } catch (e) {
    showToast((e as Error).message || '更新失败', 'error');
  } finally { busy.value = false; }
}

function reportLocation() {
  if (!navigator.geolocation) return showToast('当前浏览器不支持定位', 'error');
  busy.value = true;
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        await api.reportLocation(pos.coords.latitude, pos.coords.longitude);
        showToast('位置已更新', 'success');
      } catch (e) {
        showToast((e as Error).message || '上报失败', 'error');
      } finally { busy.value = false; }
    },
    () => {
      busy.value = false;
      showToast('定位失败，请检查浏览器定位权限', 'error');
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
  );
}

async function logout() {
  const ok = await showConfirm('确认退出当前师傅账号？', '退出登录', '确认退出');
  if (!ok) return;
  clearToken();
  router.push('/login');
}
</script>

<style scoped>
.avatar { width: 46px; height: 46px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-dark); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px; }
.stats { display: flex; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border); }
.stats > div { flex: 1; text-align: center; }
.stats strong { display: block; font-size: 18px; color: var(--brand-dark); }
.stats span { font-size: 11px; color: var(--muted); }
.skills { margin-top: 12px; }
.field-label { margin-top: 12px; font-size: 13px; color: var(--muted); }
.op { width: 100%; display: flex; align-items: center; gap: 12px; text-align: left; border: 0; border-top: 1px solid var(--border); background: transparent; padding: 13px 0; text-decoration: none; color: var(--text); }
.op > span { font-size: 20px; }
.op > div { flex: 1; }
.op strong { display: block; font-size: 14px; }
.op small { display: block; font-size: 11px; color: var(--muted); }
.op em { font-style: normal; color: var(--muted); }
.op.logout { color: var(--danger); }
</style>
