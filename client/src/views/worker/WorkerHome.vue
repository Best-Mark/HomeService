<template>
  <div class="page">
    <div class="page-head rise">
      <div class="eyebrow">WORKER STATION</div>
      <h1 class="page-title">你好，{{ worker?.realName || '师傅' }}</h1>
      <p class="page-sub">今天也把每一份服务做好，收入自然稳稳增长</p>
    </div>

    <section v-if="!worker" class="card rise rise-1">
      <div class="section-title" style="margin:0">成为认证师傅</div>
      <p class="muted">凭培训机构发放的结业证书码上岗，技能以证书认可的工种为准。</p>
      <div class="field-label">手机号</div>
      <input v-model="form.phone" class="input" maxlength="11" placeholder="注册手机号" @input="clearCert" />
      <div class="field-label">结业证书码</div>
      <div class="cert-row">
        <input v-model="form.certificateCode" class="input" placeholder="HT-XXXX-XXXX-XXXX" @input="clearCert" />
        <button class="cert-verify" :disabled="verifying || busy || !form.phone || !form.certificateCode" @click="verifyCert">
          {{ verifying ? '校验中…' : '校验证书' }}
        </button>
      </div>
      <div v-if="certSkills.length" class="cert-skills">
        <div class="field-label">证书认可工种</div>
        <div class="skill-tags">
          <span v-for="skill in certSkills" :key="skill" class="tag">{{ skill }}</span>
        </div>
        <div class="muted tiny">认证后按以上工种接单；之后学会新工种，可用新证书码在师傅资料里追加。</div>
      </div>
      <div class="field-label">真实姓名</div>
      <input v-model="form.realName" class="input" placeholder="与身份证一致" />
      <div class="field-label">身份证号</div>
      <input v-model="form.idCard" class="input" maxlength="18" placeholder="18 位身份证号，加密存储" />
      <p class="muted tiny">实名信息仅用于资质核验，仅展示脱敏号码；同一身份证只能认证一个师傅账号。</p>
      <button
        class="btn-primary"
        style="margin-top:18px"
        :disabled="busy || !certSkills.length || !form.realName.trim() || !form.idCard.trim()"
        @click="register"
      >{{ busy ? '正在提交…' : '提交认证，开启师傅端 ›' }}</button>
      <p v-if="!certSkills.length" class="muted tiny">请先校验证书，确认可接单工种后再提交认证。</p>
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
const verifying = ref(false);
const certSkills = ref<string[]>([]);
const form = reactive({ phone: '', certificateCode: '', realName: '', idCard: '' });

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

function clearCert() {
  certSkills.value = [];
}

/** 校验证书并读取认可工种：按钮 disabled + verifying 守卫成对防重入。 */
async function verifyCert() {
  if (verifying.value || busy.value) return;
  if (!/^1\d{10}$/.test(form.phone)) return showToast('请输入正确手机号', 'error');
  if (!form.certificateCode.trim()) return showToast('请输入结业证书码', 'error');
  verifying.value = true;
  try {
    const cert = await api.verifyCertificate(form.certificateCode.trim().toUpperCase(), form.phone);
    certSkills.value = ((cert?.skills ?? []) as string[]).map((skill) => String(skill));
    if (!certSkills.value.length) {
      showToast('该证书未绑定工种，请联系培训机构', 'error');
    } else {
      showToast(`已确认证书工种：${certSkills.value.join('、')}`, 'success');
    }
  } catch (e) {
    certSkills.value = [];
    showToast((e as Error).message || '证书校验失败', 'error');
  } finally {
    verifying.value = false;
  }
}

async function register() {
  if (busy.value || !certSkills.value.length) return;
  if (!/^1\d{10}$/.test(form.phone)) return showToast('请输入正确手机号', 'error');
  if (!form.certificateCode.trim()) return showToast('请输入结业证书码', 'error');
  if (!form.realName.trim()) return showToast('请输入真实姓名', 'error');
  if (!form.idCard.trim()) return showToast('请输入身份证号', 'error');
  busy.value = true;
  try {
    // 技能由服务端按证书写入；身份证由服务端加密存储，前端只传一次明文
    worker.value = await api.registerWorker({
      certificateCode: form.certificateCode.trim().toUpperCase(),
      phone: form.phone,
      realName: form.realName.trim(),
      idCard: form.idCard.trim().toUpperCase(),
      skills: [],
    });
    form.idCard = '';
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
.cert-row { display: flex; gap: 8px; align-items: stretch; }
.cert-row .input { flex: 1; min-width: 0; }
.cert-verify { flex: 0 0 auto; border: 1px solid var(--brand); background: var(--brand-wash); color: var(--brand-dark); border-radius: var(--r-md); padding: 0 14px; font-size: 13px; font-weight: 600; white-space: nowrap; }
.cert-verify:disabled { opacity: 0.5; }
.cert-skills { margin-top: 12px; padding: 12px; background: var(--brand-wash); border-radius: var(--r-md); }
.skill-tags { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0 6px; }
.muted.tiny { font-size: 12px; }
</style>
