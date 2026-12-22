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
            <div class="muted">实名 {{ worker?.idCardMasked || '未认证' }}</div>
          </div>
        </div>
        <span class="pill">{{ worker?.status === 1 ? '接单中' : '休息中' }}</span>
      </div>
      <div class="stats">
        <div><strong>{{ worker?.rating || '5.00' }}</strong><span>评分</span></div>
        <div><strong>{{ worker?.completedOrders || 0 }}</strong><span>完成单</span></div>
        <div><strong>{{ worker?.etaMinutes || 20 }}</strong><span>预计到达</span></div>
      </div>
    </section>

    <section v-if="!worker?.identityVerified" class="card rise rise-2">
      <div class="section-title">完成实名认证</div>
      <p class="muted">上传身份证照片自动识别，确认无误后提交；信息仅用于资质核验，展示只保留脱敏号码。</p>
      <div class="steps">
        <div class="step" :class="{ active: step >= 1 }"><span>1</span>上传照片</div>
        <div class="step-line"></div>
        <div class="step" :class="{ active: step >= 2 }"><span>2</span>识别预填</div>
        <div class="step-line"></div>
        <div class="step" :class="{ active: step >= 3 }"><span>3</span>确认提交</div>
      </div>

      <div class="field-label">身份证人像面</div>
      <label class="photo-pick" :class="{ picked: frontToken }">
        <input type="file" accept="image/jpeg,image/png" :disabled="photoBusy" @change="onPick('front', $event)" />
        <span>{{ photoBusy && picking === 'front' ? '上传中…' : frontToken ? '已上传，点击更换' : '＋ 点击上传照片' }}</span>
      </label>
      <div class="field-label">身份证国徽面（选传）</div>
      <label class="photo-pick" :class="{ picked: backToken }">
        <input type="file" accept="image/jpeg,image/png" :disabled="photoBusy" @change="onPick('back', $event)" />
        <span>{{ photoBusy && picking === 'back' ? '上传中…' : backToken ? '已上传，点击更换' : '＋ 点击上传照片' }}</span>
      </label>
      <button class="link-btn" @click="step = 3">没有照片？手工填写 ›</button>

      <template v-if="step >= 2">
        <button
          class="btn-secondary ocr-btn"
          :disabled="ocrBusy || !frontToken"
          @click="runOcr"
        >{{ ocrBusy ? '识别中…' : '识别并预填姓名与身份证号' }}</button>
        <p v-if="ocrMessage" class="muted tiny">{{ ocrMessage }}</p>
      </template>

      <template v-if="step >= 3">
        <div class="field-label">真实姓名</div>
        <input v-model="identityForm.realName" class="input" placeholder="与身份证一致" />
        <div class="field-label">身份证号</div>
        <input v-model="identityForm.idCard" class="input" maxlength="18" placeholder="18 位身份证号" />
        <button
          class="btn-primary"
          style="margin-top:14px"
          :disabled="identityBusy || !identityForm.realName.trim() || !identityForm.idCard.trim()"
          @click="submitIdentity"
        >{{ identityBusy ? '提交中…' : '确认并提交实名' }}</button>
      </template>
    </section>

    <section class="card rise rise-2">
      <div class="section-title">编辑资料</div>
      <div class="field-label">真实姓名</div>
      <input v-model="form.realName" class="input" placeholder="真实姓名" />
      <button class="btn-primary" style="margin-top:14px" :disabled="busy" @click="save">保存资料</button>
    </section>

    <section class="card rise rise-3">
      <div class="section-title">技能授权</div>
      <p class="muted">可接单工种来自结业证书。学会新工种后，用培训机构新发的证书码追加。</p>
      <div class="skills">
        <span v-for="skill in worker?.skills || []" :key="skill" class="tag">{{ skill }}</span>
        <span v-if="!worker?.skills?.length" class="muted">暂无授权工种，请联系培训机构</span>
      </div>
      <button class="btn-secondary claim-btn" :disabled="claimBusy" @click="claimOpen = true">追加技能 ›</button>
    </section>

    <section class="card rise rise-4">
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

    <BottomSheet v-model="claimOpen" title="追加技能">
      <div class="claim-form">
        <p class="claim-tip">输入新结业证书码，核销后该证书工种会并入你的可接单技能。</p>
        <div class="field-label">手机号</div>
        <input v-model="claimForm.phone" class="input" maxlength="11" placeholder="与证书绑定一致" />
        <div class="field-label">新结业证书码</div>
        <input v-model="claimForm.code" class="input" placeholder="HT-XXXX-XXXX-XXXX" />
        <button
          class="btn-primary claim-submit"
          :disabled="claimBusy || !claimForm.code.trim() || !claimForm.phone.trim()"
          @click="claim"
        >{{ claimBusy ? '追加中…' : '确认追加' }}</button>
      </div>
    </BottomSheet>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api, clearToken } from '@/api';
import BottomSheet from '@/components/BottomSheet.vue';
import { showConfirm, showToast } from '@/utils/toast';

const router = useRouter();
const worker = ref<any>(null);
const busy = ref(false);
const form = reactive({ realName: '' });
const claimOpen = ref(false);
const claimBusy = ref(false);
const claimForm = reactive({ code: '', phone: '' });
const identityBusy = ref(false);
const identityForm = reactive({ realName: '', idCard: '' });
const step = ref(1);
const frontToken = ref('');
const backToken = ref('');
const photoBusy = ref(false);
const picking = ref<'front' | 'back' | ''>('');
const ocrBusy = ref(false);
const ocrMessage = ref('');

async function load() {
  try {
    const view = await api.workerOverview();
    worker.value = view.worker;
    form.realName = view.worker?.realName || '';
  } catch (e) {
    showToast((e as Error).message || '资料加载失败', 'error');
  }
}
onMounted(load);

async function save() {
  if (busy.value) return;
  busy.value = true;
  try {
    await api.updateWorkerProfile({ realName: form.realName.trim() });
    showToast('资料已保存', 'success');
    await load();
  } catch (e) {
    showToast((e as Error).message || '保存失败', 'error');
  } finally { busy.value = false; }
}

/** 分步实名第 1 步：上传证件照到私有目录，只拿 token，前端不持有可公开访问地址。 */
async function onPick(side: 'front' | 'back', event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  if (!/^image\/(png|jpe?g)$/.test(file.type)) return showToast('仅支持 JPG / PNG 图片', 'error');
  if (file.size > 5 * 1024 * 1024) return showToast('图片不能超过 5MB', 'error');
  if (photoBusy.value) return;
  photoBusy.value = true;
  picking.value = side;
  try {
    const res = await api.uploadIdentityPhoto(side, file);
    if (side === 'front') frontToken.value = res.token;
    else backToken.value = res.token;
    step.value = Math.max(step.value, 2);
    showToast('照片已上传', 'success');
  } catch (e) {
    showToast((e as Error).message || '照片上传失败', 'error');
  } finally {
    photoBusy.value = false;
    picking.value = '';
    input.value = '';
  }
}

/** 分步实名第 2 步：OCR 只预填，失败/未配置时明确提示手工填写，不阻断提交。 */
async function runOcr() {
  if (ocrBusy.value || !frontToken.value) return;
  ocrBusy.value = true;
  try {
    const res = await api.recognizeIdentityPhoto(frontToken.value, 'front');
    if (res.name) identityForm.realName = res.name;
    if (res.idCard) identityForm.idCard = res.idCard;
    ocrMessage.value = res.message || (res.name || res.idCard ? '已识别，请核对后提交' : '');
    step.value = 3;
  } catch (e) {
    ocrMessage.value = 'OCR 识别暂时不可用，请手工填写姓名与身份证号';
    step.value = 3;
  } finally {
    ocrBusy.value = false;
  }
}

/** 分步实名第 3 步：用户确认后提交，按钮 disabled + identityBusy 守卫成对防重入。 */
async function submitIdentity() {
  if (identityBusy.value) return;
  if (!identityForm.realName.trim() || !identityForm.idCard.trim()) return;
  identityBusy.value = true;
  try {
    const updated = await api.verifyIdentity({
      realName: identityForm.realName.trim(),
      idCard: identityForm.idCard.trim().toUpperCase(),
      frontToken: frontToken.value || undefined,
      backToken: backToken.value || undefined,
    });
    worker.value = updated;
    identityForm.idCard = '';
    showToast('实名认证已完成', 'success');
  } catch (e) {
    showToast((e as Error).message || '实名认证失败', 'error');
  } finally {
    identityBusy.value = false;
  }
}

/** 追加技能：按钮 disabled + claimBusy 守卫成对防重入，成功后刷新档案。 */
async function claim() {
  if (claimBusy.value) return;
  if (!/^1\d{10}$/.test(claimForm.phone)) return showToast('请输入正确手机号', 'error');
  if (!claimForm.code.trim()) return showToast('请输入新结业证书码', 'error');
  claimBusy.value = true;
  try {
    const updated = await api.claimCertificate(claimForm.code.trim().toUpperCase(), claimForm.phone);
    claimOpen.value = false;
    claimForm.code = '';
    showToast(`已追加：${(updated.skills || []).join('、')}`, 'success');
    await load();
  } catch (e) {
    showToast((e as Error).message || '追加失败', 'error');
  } finally {
    claimBusy.value = false;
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
.skills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.field-label { margin-top: 12px; font-size: 13px; color: var(--muted); }
.btn-secondary { border: 1px solid var(--border-strong); background: #fff; color: var(--brand-dark); border-radius: var(--r-md); padding: 10px 14px; font-weight: 600; }
.claim-btn { margin-top: 14px; }
.claim-form { padding-bottom: 4px; }
.claim-tip { font-size: 13px; color: var(--muted); margin: 0 0 6px; }
.claim-submit { width: 100%; margin-top: 18px; }
.op { width: 100%; display: flex; align-items: center; gap: 12px; text-align: left; border: 0; border-top: 1px solid var(--border); background: transparent; padding: 13px 0; text-decoration: none; color: var(--text); }
.op > span { font-size: 20px; }
.op > div { flex: 1; }
.op strong { display: block; font-size: 14px; }
.op small { display: block; font-size: 11px; color: var(--muted); }
.op em { font-style: normal; color: var(--muted); }
.op.logout { color: var(--danger); }
.steps { display: flex; align-items: center; margin: 14px 0 6px; }
.step { display: flex; align-items: center; gap: 5px; font-size: 12px; color: var(--muted); white-space: nowrap; }
.step span { width: 19px; height: 19px; border-radius: 50%; background: var(--border); color: var(--muted); display: inline-flex; align-items: center; justify-content: center; font-size: 11px; }
.step.active { color: var(--brand-dark); font-weight: 600; }
.step.active span { background: var(--brand); color: #fff; }
.step-line { flex: 1; height: 1px; background: var(--border); margin: 0 6px; }
.photo-pick { display: flex; align-items: center; justify-content: center; margin-top: 6px; min-height: 46px; border: 1px dashed var(--border-strong); border-radius: var(--r-md); color: var(--brand-dark); font-size: 13px; cursor: pointer; background: var(--brand-wash); }
.photo-pick.picked { border-style: solid; }
.photo-pick input { display: none; }
.link-btn { border: 0; background: transparent; color: var(--brand); font-size: 12px; padding: 8px 0 0; }
.ocr-btn { width: 100%; margin-top: 14px; }
</style>
