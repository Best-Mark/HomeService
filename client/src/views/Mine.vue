<template>
  <div class="page">
    <!-- 账户头图：温馨问候 + 身份 -->
    <section class="profile-hero rise">
      <div class="hero-glow"></div>
      <div class="profile-inner" v-if="auth.isLogged">
        <span class="avatar profile-avatar">{{ (auth.profile?.nickname || '用').slice(0, 1) }}</span>
        <div>
          <div class="profile-name">{{ auth.profile?.nickname || '亲爱的用户' }}</div>
          <div class="profile-phone">{{ auth.profile?.phone || '未绑定手机号' }}</div>
          <span class="profile-badge">✦ 安心会员</span>
        </div>
      </div>
      <div class="profile-inner" v-else>
        <span class="avatar profile-avatar">客</span>
        <div>
          <div class="profile-name">你好，访客</div>
          <div class="profile-phone">登录后享受专属服务</div>
          <button class="hero-login" @click="router.push('/login')">立即登录 ›</button>
        </div>
      </div>
    </section>

    <div class="card rise rise-1" v-if="auth.isWorker">
      <div class="row between">
        <div>
          <div class="section-title" style="margin:0">接单工作台</div>
          <div class="muted">{{ worker?.status === 1 ? '接单中 · 正在为您匹配订单' : '休息中 · 打开开关开始接单' }} · 完成 {{ worker?.completedOrders || 0 }} 单</div>
        </div>
        <button
          class="switch"
          :class="{ on: worker?.status === 1 }"
          :disabled="toggling"
          @click="toggleWork"
        ><span class="knob"></span></button>
      </div>
      <button class="link-row" @click="router.push('/worker')">进入工作台，查看收入 ›</button>
    </div>

    <div class="card rise rise-1" v-else-if="auth.isLogged">
      <div class="row between">
        <div>
          <div class="section-title" style="margin:0">成为认证师傅</div>
          <div class="muted">持结业证书码上岗，空闲时间接单增收</div>
        </div>
        <span class="card-badge">推荐</span>
      </div>
      <button class="btn-primary" style="margin-top:14px" @click="router.push('/worker')">立即认证 ›</button>
    </div>

    <div class="section-head">
      <div><div class="section-title">常用服务</div><div class="section-desc">更多能力正在路上</div></div>
    </div>
    <div class="card menu-card rise rise-2">
      <button class="menu-item" @click="toast('企业/机构入驻即将开放')"><span class="menu-icon">🏢</span><span>企业/机构入驻</span><span class="soon">即将开放</span><span class="chev">›</span></button>
      <button class="menu-item" @click="router.push('/orders')"><span class="menu-icon">⭐</span><span>我的评价</span><span class="soon">在订单中查看</span><span class="chev">›</span></button>
      <button class="menu-item" @click="toast('联系客服：400-XXX-XXXX')"><span class="menu-icon">💬</span><span>联系客服</span><span class="chev">›</span></button>
      <button v-if="auth.isLogged" class="menu-item logout" @click="logout"><span class="menu-icon">↪</span><span>退出登录</span><span class="chev">›</span></button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { getLocation } from '@/utils/geo';
import { showToast } from '@/utils/toast';

const router = useRouter();
const auth = useAuthStore();
const worker = ref<any>(null);
const toggling = ref(false);

onMounted(async () => {
  if (!auth.isLogged) return;
  await auth.loadProfile();
  if (auth.isWorker) {
    worker.value = await api.workerMe().catch(() => null);
  }
});

function toast(msg: string) { showToast(msg); }

function logout() {
  auth.logout();
  showToast('已安全退出', 'success');
  router.push('/login');
}

/** 接单开关：disabled + busy 守卫成对防重入。 */
async function toggleWork() {
  if (toggling.value || !worker.value) return;
  toggling.value = true;
  try {
    const next = worker.value.status === 1 ? 2 : 1;
    await api.setWorkerStatus(next);
    worker.value = await api.workerMe();
    if (next === 1) {
      try {
        const loc = await getLocation();
        await api.reportLocation(loc.lat, loc.lng);
      } catch { /* 定位失败不阻断接单状态 */ }
    }
    showToast(next === 1 ? '已开始接单，祝您接单顺利' : '已切换为休息中', 'success');
  } catch (e) {
    showToast((e as Error).message || '操作失败', 'error');
  } finally {
    toggling.value = false;
  }
}
</script>

<style scoped>
.profile-hero { position: relative; overflow: hidden; border-radius: var(--r-lg); background: linear-gradient(125deg, #1b9277, #0f6552); margin-bottom: 16px; box-shadow: 0 12px 30px rgba(20, 116, 93, 0.2); }
.hero-glow { position: absolute; width: 200px; height: 200px; border-radius: 50%; right: -50px; top: -90px; background: rgba(255,255,255,0.08); animation: breathe 5s ease-in-out infinite; }
.profile-inner { position: relative; display: flex; align-items: center; padding: 26px 20px; color: #fff; }
.profile-avatar { width: 58px; height: 58px; background: rgba(255,255,255,0.18); border: 2px solid rgba(255,255,255,0.5); font-size: 24px; box-shadow: none; }
.profile-name { font-size: 20px; font-weight: 700; margin-left: 14px; }
.profile-phone { font-size: 12px; opacity: 0.8; margin-left: 14px; margin-top: 2px; }
.profile-badge { display: inline-block; margin-left: 14px; margin-top: 6px; font-size: 11px; background: rgba(255,255,255,0.18); border-radius: var(--r-pill); padding: 2px 10px; }
.hero-login { margin-left: 14px; margin-top: 8px; border: 0; background: #fff; color: var(--brand-dark); border-radius: var(--r-pill); padding: 5px 14px; font-size: 12px; font-weight: 700; }
.card-badge { font-size: 11px; color: #b96a3d; background: var(--accent-soft); padding: 3px 10px; border-radius: var(--r-pill); }
.switch { width: 50px; height: 28px; border-radius: 14px; border: 0; background: #d8ddd9; padding: 3px; cursor: pointer; transition: background var(--dur) var(--ease); }
.switch.on { background: var(--brand); }
.knob { display: block; width: 22px; height: 22px; border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(0,0,0,0.14); transition: transform var(--dur) var(--ease); }
.switch.on .knob { transform: translateX(22px); }
.link-row { display: block; width: 100%; margin-top: 14px; padding: 12px 0 0; border: 0; border-top: 1px solid var(--border); background: transparent; color: var(--brand); text-align: left; font-size: 14px; font-weight: 600; cursor: pointer; }
.menu-card { padding: 6px 16px; }
.menu-item { display: flex; align-items: center; width: 100%; padding: 14px 0; border: 0; border-bottom: 1px solid var(--border); background: transparent; font-size: 15px; text-align: left; transition: padding-left var(--dur) var(--ease); }
.menu-item:last-child { border-bottom: 0; }
.menu-item:hover { padding-left: 4px; }
.menu-icon { width: 28px; font-size: 17px; }
.soon { margin-left: auto; font-size: 11px; color: var(--muted); background: #f5f3ef; border-radius: var(--r-pill); padding: 2px 8px; }
.chev { margin-left: auto; color: var(--border-strong); font-size: 20px; }
.soon + .chev { margin-left: 8px; }
.logout { color: var(--danger); }
</style>
