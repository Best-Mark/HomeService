<template>
  <div class="page">
    <div class="page-head rise">
      <div class="eyebrow">MY INCOME</div>
      <h1 class="page-title">收入提现</h1>
      <p class="page-sub">结算透明，提现有据可查</p>
    </div>

    <section class="wallet-card rise rise-1">
      <div class="wallet-label">可提现金额（元）</div>
      <div class="wallet-amount">¥ {{ wallet.available || '0.00' }}</div>
      <div class="wallet-foot">
        <span>累计结算 ¥{{ wallet.earned || '0.00' }}</span>
        <span>待结算 ¥{{ wallet.unsettled || '0.00' }}</span>
        <span>待审核 ¥{{ wallet.pending || '0.00' }}</span>
      </div>
      <div v-if="Number(wallet.unsettled || 0) > 0" class="wallet-note">
        待结算收入暂不可提现，结算完成后自动进入可提现余额。
      </div>
    </section>

    <section class="card rise rise-2">
      <div class="section-head" style="margin-top:0">
        <div>
          <div class="section-title">收款账户</div>
          <div class="section-desc">账户信息加密存储，列表只显示掩码</div>
        </div>
      </div>
      <div v-if="accounts.length" class="account-list">
        <div v-for="item in accounts" :key="item.target" class="account-row">
          <div>
            <strong>{{ targetLabel(item.target) }}</strong>
            <div class="muted">{{ item.account }} · {{ item.accountName }}</div>
          </div>
          <button class="link" @click="editAccount(item)">更换</button>
        </div>
      </div>
      <div v-else class="empty">尚未绑定收款账户，先绑定后再提现</div>

      <div class="form-box">
        <div class="targets">
          <button v-for="t in targets" :key="t.value" :class="{ active: form.target === t.value }" @click="form.target = t.value">
            {{ t.label }}
          </button>
        </div>
        <div class="field-label">收款账号</div>
        <input v-model="form.account" class="input" placeholder="微信号 / 支付宝账号 / 银行卡号" />
        <div class="field-label">收款人姓名</div>
        <input v-model="form.accountName" class="input" placeholder="与收款账户一致" />
        <div v-if="form.target === 'bank'" class="field-label">开户行</div>
        <input v-if="form.target === 'bank'" v-model="form.bankName" class="input" placeholder="如：招商银行深圳分行" />
        <button class="btn-primary" style="margin-top:14px" :disabled="busy" @click="bind">保存收款账户</button>
      </div>
    </section>

    <section class="card rise rise-3">
      <div class="section-title">申请提现</div>
      <div class="muted tiny">单笔最低 ¥{{ wallet.minAmount || 10 }} · 每日最多 {{ wallet.dailyLimit || 3 }} 次 · 今日已用 {{ wallet.todayUsed || 0 }} 次</div>
      <div class="amount-row">
        <span>¥</span>
        <input v-model.number="form.amount" class="amount-input" type="number" min="0" step="0.01" placeholder="0.00" />
      </div>
      <div class="quick-amounts">
        <button v-for="v in [50, 100, 300]" :key="v" @click="form.amount = v">¥{{ v }}</button>
        <button @click="form.amount = Number(wallet.available || 0)">全部提现</button>
      </div>
      <button class="btn-primary" style="margin-top:12px" :disabled="busy" @click="apply">提交提现申请</button>
      <div class="form-note">提交后进入平台审核，审核通过后安排打款；驳回金额自动释放。</div>
    </section>

    <section class="card rise rise-4">
      <div class="section-title">提现记录</div>
      <div v-if="!records.length" class="empty">暂无提现记录</div>
      <div v-for="row in records" :key="row.id" class="record">
        <div class="row between">
          <strong>¥{{ row.amount }}</strong>
          <span class="tag" :class="{ 'tag-warm': row.status === 0 }">{{ statusLabel(row.status) }}</span>
        </div>
        <div class="muted tiny">{{ row.withdrawalNo }} · {{ targetLabel(row.target) }} {{ row.account }}</div>
        <div v-if="row.remark" class="muted tiny">备注：{{ row.remark }}</div>
        <button v-if="row.status === 0" class="cancel" :disabled="busy" @click="cancel(row)">取消申请</button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { api } from '@/api';
import { showConfirm, showToast } from '@/utils/toast';

const wallet = ref<any>({});
const accounts = ref<any[]>([]);
const records = ref<any[]>([]);
const busy = ref(false);
const targets = [
  { value: 'wechat', label: '微信零钱' },
  { value: 'alipay', label: '支付宝' },
  { value: 'bank', label: '银行卡' },
];
const form = reactive<any>({
  target: 'wechat', account: '', accountName: '', bankName: '', amount: 0,
});

function targetLabel(value: string) {
  return targets.find((t) => t.value === value)?.label || value;
}
function statusLabel(status: number) {
  return status === 0 ? '待审核' : status === 1 ? '已打款' : '已驳回/已取消';
}

async function load() {
  try {
    const [w, a, r] = await Promise.all([api.wallet(), api.withdrawAccount(), api.withdrawList()]);
    wallet.value = w;
    accounts.value = a;
    records.value = r;
  } catch (e) {
    showToast((e as Error).message || '收入信息加载失败', 'error');
  }
}
onMounted(load);

function editAccount(item: any) {
  form.target = item.target;
  form.account = '';
  form.accountName = item.accountName || '';
  form.bankName = item.bankName || '';
}

async function bind() {
  if (busy.value) return;
  if (!form.account.trim() || !form.accountName.trim()) return showToast('请填写收款账号和姓名', 'error');
  busy.value = true;
  try {
    await api.bindWithdrawAccount({
      target: form.target,
      account: form.account.trim(),
      accountName: form.accountName.trim(),
      bankName: form.bankName.trim(),
    });
    showToast('收款账户已保存', 'success');
    form.account = '';
    await load();
  } catch (e) {
    showToast((e as Error).message || '保存失败', 'error');
  } finally { busy.value = false; }
}

async function apply() {
  if (busy.value) return;
  const amount = Number(form.amount);
  if (!amount || amount <= 0) return showToast('请输入提现金额', 'error');
  const ok = await showConfirm(`确认提现 ¥${amount.toFixed(2)}？`, '提交申请', '确认提交');
  if (!ok) return;
  busy.value = true;
  try {
    await api.withdrawApply({ amount, target: form.target });
    showToast('提现申请已提交', 'success');
    form.amount = 0;
    await load();
  } catch (e) {
    showToast((e as Error).message || '提交失败', 'error');
  } finally { busy.value = false; }
}

async function cancel(row: any) {
  if (busy.value) return;
  const ok = await showConfirm('确认取消这笔提现申请？', '取消申请', '确认取消');
  if (!ok) return;
  busy.value = true;
  try {
    await api.withdrawCancel(row.id);
    showToast('申请已取消', 'success');
    await load();
  } catch (e) {
    showToast((e as Error).message || '取消失败', 'error');
  } finally { busy.value = false; }
}
</script>

<style scoped>
.wallet-card { background: linear-gradient(135deg, #17846b, #0f6b56); color: #fff; border-radius: var(--r-lg); padding: 22px; box-shadow: var(--shadow-brand); margin-bottom: 14px; }
.wallet-label { font-size: 12px; opacity: 0.85; }
.wallet-amount { font-size: 34px; font-weight: 700; margin: 4px 0 12px; }
.wallet-foot { display: flex; gap: 18px; font-size: 12px; opacity: 0.9; border-top: 1px solid rgba(255,255,255,.25); padding-top: 10px; }
.wallet-note { margin-top: 10px; font-size: 12px; color: #fff3df; background: rgba(255,255,255,.16); border-radius: var(--r-md); padding: 8px 10px; }
.account-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-top: 1px solid var(--border); }
.link { border: 0; background: transparent; color: var(--brand); font-size: 13px; }
.form-box { margin-top: 12px; padding: 14px; background: var(--brand-wash); border-radius: var(--r-md); }
.targets { display: flex; gap: 8px; }
.targets button { flex: 1; border: 1px solid var(--border-strong); background: #fff; border-radius: var(--r-pill); padding: 7px; font-size: 12px; }
.targets button.active { background: var(--brand); border-color: var(--brand); color: #fff; }
.field-label { margin-top: 10px; font-size: 13px; color: var(--muted); }
.amount-row { display: flex; align-items: center; gap: 8px; margin-top: 10px; background: var(--bg); border-radius: var(--r-md); padding: 10px 14px; }
.amount-row span { font-size: 20px; font-weight: 700; color: var(--brand-dark); }
.amount-input { flex: 1; border: 0; outline: 0; background: transparent; font-size: 24px; font-weight: 700; }
.quick-amounts { display: flex; gap: 8px; margin-top: 10px; }
.quick-amounts button { flex: 1; border: 1px solid var(--border-strong); background: #fff; border-radius: var(--r-sm); padding: 7px; font-size: 12px; }
.form-note { margin-top: 10px; font-size: 11px; color: var(--muted); text-align: center; }
.record { padding: 12px 0; border-top: 1px solid var(--border); }
.cancel { margin-top: 8px; border: 0; background: transparent; color: var(--danger); font-size: 12px; padding: 0; }
</style>
