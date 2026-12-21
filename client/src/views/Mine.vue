<template>
  <div class="page">
    <div class="card profile" v-if="auth.isLogged">
      <div class="avatar">{{ (auth.profile?.nickname || '用').slice(0, 1) }}</div>
      <div>
        <div class="nickname">{{ auth.profile?.nickname }}</div>
        <div class="muted">{{ auth.profile?.phone || '未绑定手机号' }}</div>
      </div>
    </div>
    <div class="card" v-else>
      <div class="muted">尚未登录</div>
      <button class="btn-primary" style="margin-top:12px" @click="router.push('/login')">立即登录</button>
    </div>

    <div class="card" v-if="auth.isWorker">
      <div class="row between">
        <div>
          <div class="section-title" style="margin:0">接单工作台</div>
          <div class="muted">{{ worker?.status === 1 ? '接单中' : '休息中' }} · 完成 {{ worker?.completedOrders || 0 }} 单</div>
        </div>
        <button
          class="switch"
          :class="{ on: worker?.status === 1 }"
          :disabled="toggling"
          @click="toggleWork"
        ><span class="knob"></span></button>
      </div>
      <button class="link-row" @click="router.push('/worker')">进入工作台 ›</button>
    </div>

    <div class="card" v-else-if="auth.isLogged">
      <div class="section-title" style="margin:0">成为认证师傅</div>
      <div class="muted">持结业证书码上岗，接单更放心</div>
      <button class="btn-primary" style="margin-top:14px" @click="router.push('/worker')">立即认证</button>
    </div>

    <div class="card">
      <div class="menu-item" @click="toast('企业/机构入驻入口即将开放')">企业/机构入驻 ›</div>
      <div class="menu-item" @click="toast('我的评价即将开放')">我的评价 ›</div>
      <div class="menu-item" @click="toast('联系客服：400-XXX-XXXX')">联系客服 ›</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { getLocation } from '@/utils/geo';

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
  } catch (e) {
    alert((e as Error).message || '操作失败');
  } finally {
    toggling.value = false;
  }
}

function toast(msg: string) {
  alert(msg);
}
</script>

<style scoped>
.profile { display: flex; align-items: center; gap: 14px; }
.avatar { width: 52px; height: 52px; border-radius: 50%; background: var(--brand); color: #fff; font-size: 22px; display: flex; align-items: center; justify-content: center; }
.nickname { font-weight: 600; font-size: 17px; }
.switch { width: 48px; height: 26px; border-radius: 13px; border: 0; background: #d8dbe0; padding: 3px; cursor: pointer; transition: background 0.2s; }
.switch.on { background: var(--brand); }
.knob { display: block; width: 20px; height: 20px; border-radius: 50%; background: #fff; transition: transform 0.2s; }
.switch.on .knob { transform: translateX(22px); }
.link-row { display: block; width: 100%; margin-top: 14px; padding: 12px 0 0; border: 0; border-top: 1px solid var(--border); background: transparent; color: var(--brand); text-align: left; cursor: pointer; }
.menu-item { padding: 14px 0; border-bottom: 1px solid var(--border); font-size: 15px; cursor: pointer; }
.menu-item:last-child { border-bottom: 0; }
</style>
