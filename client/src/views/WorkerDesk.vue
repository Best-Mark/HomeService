<template>
  <div class="page">
    <div class="card">
      <div class="section-title" style="margin:0">师傅认证</div>
      <div class="muted">需持唯一结业证书码注册，一码一人，审核通过后解锁接单</div>

      <div v-if="worker" class="worker-ok">
        <div class="row between">
          <div>
            <div class="worker-name">{{ worker.realName }}</div>
            <div class="muted">评分 {{ worker.rating }} · 完成 {{ worker.completedOrders }} 单</div>
          </div>
          <span class="tag">{{ worker.status === 1 ? '接单中' : worker.status === 2 ? '休息中' : '待审核' }}</span>
        </div>
        <div style="margin-top:10px">
          <span v-for="s in worker.skills" :key="s" class="tag">{{ s }}</span>
        </div>
      </div>

      <div v-else class="register-form">
        <div class="field-label" style="margin-top:16px">手机号</div>
        <input v-model="form.phone" class="input" placeholder="注册手机号" maxlength="11" />
        <div class="field-label" style="margin-top:12px">结业证书码</div>
        <input v-model="form.certificateCode" class="input" placeholder="HT-XXXX-XXXX-XXXX" />
        <div class="field-label" style="margin-top:12px">姓名</div>
        <input v-model="form.realName" class="input" placeholder="真实姓名" />
        <div class="field-label" style="margin-top:12px">擅长技能（逗号分隔）</div>
        <input v-model="form.skills" class="input" placeholder="日常保洁,深度保洁" />
        <button class="btn-primary" style="margin-top:16px" :disabled="busy" @click="register">
          {{ busy ? '认证中…' : '提交认证' }}
        </button>
      </div>
    </div>

    <div class="card" v-if="worker">
      <div class="section-title" style="margin:0">我的收入</div>
      <div class="muted">可提现（元）</div>
      <div class="wallet-amount">{{ wallet }}</div>
      <div class="muted" style="margin-top:8px">提现功能待接入支付网关</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue';
import { api } from '@/api';

const worker = ref<any>(null);
const wallet = ref('0.00');
const busy = ref(false);
const form = reactive({ phone: '', certificateCode: '', realName: '', skills: '' });

onMounted(async () => {
  try {
    worker.value = await api.workerMe();
    const list = await api.mySettlements().catch(() => []);
    wallet.value = (list || []).reduce((s: number, x: any) => s + Number(x.amount), 0).toFixed(2);
  } catch {
    worker.value = null;
  }
});

async function register() {
  if (busy.value) return;
  if (!/^1\d{10}$/.test(form.phone)) return alert('请输入正确手机号');
  if (!form.certificateCode) return alert('请输入结业证书码');
  busy.value = true;
  try {
    worker.value = await api.registerWorker({
      certificateCode: form.certificateCode.trim().toUpperCase(),
      phone: form.phone,
      realName: form.realName,
      skills: form.skills.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
    });
  } catch (e) {
    alert((e as Error).message || '认证失败');
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.worker-ok { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border); }
.worker-name { font-weight: 600; font-size: 17px; }
.wallet-amount { font-size: 32px; font-weight: 700; color: var(--brand); margin-top: 4px; }
</style>
