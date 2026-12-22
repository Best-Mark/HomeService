<template>
  <div class="page">
    <div class="page-head rise">
      <div class="eyebrow">WORKER DESK</div>
      <h1 class="page-title">师傅工作台</h1>
      <p class="page-sub">持证上岗，让每一份服务都被看见</p>
    </div>

    <section class="value-card rise rise-1">
      <div class="value-icon">🎓</div>
      <div>
        <div class="value-title">认证师傅，接单更安心</div>
        <div class="value-desc">唯一结业证书码注册 · 一码一人 · 审核通过解锁接单</div>
      </div>
    </section>

    <div class="card rise rise-2">
      <div class="row between">
        <div class="section-title" style="margin:0">师傅认证</div>
        <span class="pill">{{ worker ? '已认证' : '待认证' }}</span>
      </div>

      <div v-if="worker" class="worker-ok">
        <div class="row between">
          <div class="row">
            <span class="avatar avatar-sm">{{ (worker.realName || '师').slice(0, 1) }}</span>
            <div style="margin-left:10px">
              <div class="worker-name">{{ worker.realName }}</div>
              <div class="muted">评分 {{ worker.rating }} · 完成 {{ worker.completedOrders }} 单</div>
            </div>
          </div>
          <span class="tag">{{ worker.status === 1 ? '接单中' : worker.status === 2 ? '休息中' : '待审核' }}</span>
        </div>
        <div class="worker-skills">
          <span v-for="s in worker.skills" :key="s" class="tag">{{ s }}</span>
        </div>
      </div>

      <div v-else class="register-form">
        <div class="field-label" style="margin-top:18px">手机号</div>
        <input v-model="form.phone" class="input" placeholder="注册手机号" maxlength="11" />
        <div class="field-label" style="margin-top:14px">结业证书码</div>
        <input v-model="form.certificateCode" class="input" placeholder="HT-XXXX-XXXX-XXXX" />
        <div class="field-label" style="margin-top:14px">姓名</div>
        <input v-model="form.realName" class="input" placeholder="真实姓名" />
        <div class="field-label" style="margin-top:14px">擅长技能（逗号分隔）</div>
        <input v-model="form.skills" class="input" placeholder="日常保洁,深度保洁" />
        <button class="btn-primary" style="margin-top:20px" :disabled="busy" @click="register">
          {{ busy ? '正在提交认证…' : '提交认证，开始接单 ›' }}
        </button>
        <div class="form-note">🔒 证书信息仅用于资质核验，严格保密</div>
      </div>
    </div>

    <div class="card income-card rise rise-3" v-if="worker">
      <div class="row between">
        <div class="section-title" style="margin:0">我的收入</div>
        <span class="pill">累计结算</span>
      </div>
      <div class="muted">可提现（元）</div>
      <div class="wallet-amount">¥ {{ wallet }}</div>
      <div class="income-foot">
        <span>提现功能即将开放，敬请期待</span>
        <button class="income-btn" @click="toast('结算明细即将开放')">查看明细 ›</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue';
import { api } from '@/api';
import { showToast } from '@/utils/toast';

const worker = ref<any>(null);
const wallet = ref('0.00');
const busy = ref(false);
const form = reactive({ phone: '', certificateCode: '', realName: '', skills: '' });

function toast(msg: string, kind: 'info' | 'success' | 'error' = 'info') { showToast(msg, kind); }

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
  if (!/^1\d{10}$/.test(form.phone)) return toast('请输入正确手机号', 'error');
  if (!form.certificateCode) return toast('请输入结业证书码', 'error');
  busy.value = true;
  try {
    worker.value = await api.registerWorker({
      certificateCode: form.certificateCode.trim().toUpperCase(),
      phone: form.phone,
      realName: form.realName,
      skills: form.skills.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
    });
    toast('认证提交成功，请耐心等待审核', 'success');
  } catch (e) {
    toast((e as Error).message || '认证失败', 'error');
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.page-head { margin-bottom: 14px; }
.value-card { display: flex; align-items: center; background: var(--accent-soft); border: 1px solid #f3e0d1; border-radius: var(--r-lg); padding: 16px 18px; margin-bottom: 14px; }
.value-icon { width: 44px; height: 44px; border-radius: 14px; background: #fff; display: flex; align-items: center; justify-content: center; font-size: 22px; margin-right: 12px; }
.value-title { font-weight: 700; color: #8d4f2c; }
.value-desc { font-size: 12px; color: #a9714e; margin-top: 2px; }
.worker-ok { margin-top: 18px; padding-top: 18px; border-top: 1px solid var(--border); }
.worker-skills { margin-top: 12px; }
.worker-name { font-weight: 700; font-size: 16px; }
.form-note { text-align: center; font-size: 12px; color: var(--muted); margin-top: 12px; }
.income-card { background: linear-gradient(135deg, #f2f9f6, #fff); }
.wallet-amount { font-size: 34px; font-weight: 700; color: var(--brand-dark); margin: 4px 0 12px; }
.income-foot { display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--border); padding-top: 12px; font-size: 12px; color: var(--muted); }
.income-btn { border: 0; background: transparent; color: var(--brand); font-size: 13px; font-weight: 600; }
</style>
