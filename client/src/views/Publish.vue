<template>
  <div class="page">
    <div class="page-head rise">
      <div class="eyebrow">PUBLISH A REQUEST</div>
      <h1 class="page-title">发布需求</h1>
      <p class="page-sub">说清楚需求，系统为您智能匹配持证师傅</p>
    </div>

    <!-- 三步进度：给用户明确预期 -->
    <div class="steps rise rise-1">
      <div class="step active"><span class="step-n">1</span><span>选服务</span></div>
      <div class="step-line"></div>
      <div class="step" :class="{ active: form.serviceType }"><span class="step-n">2</span><span>说需求</span></div>
      <div class="step-line"></div>
      <div class="step"><span class="step-n">3</span><span>智能匹配</span></div>
    </div>

    <div v-if="pickedWorker" class="card picked-card rise rise-1">
      <div class="row between">
        <div>
          <div class="field-label" style="margin:0">已指定师傅</div>
          <div class="picked-name">{{ pickedWorker }}</div>
          <div class="field-note">需求将直接发给 TA 确认，确认后开始服务；TA 拒绝或超时你可以继续匹配或重新发布。</div>
        </div>
        <button class="picked-cancel" @click="clearPicked">取消指定</button>
      </div>
    </div>

    <div class="card rise rise-1">
      <div class="card-head"><span class="card-icon">✦</span><span class="field-label" style="margin:0">服务类型</span></div>
      <div class="template-list">
        <button
          v-for="t in templates"
          :key="t"
          class="template"
          :class="{ active: form.serviceType === t }"
          @click="form.serviceType = t"
        >{{ t }}</button>
      </div>
      <div v-if="!templates.length" class="field-note">服务类型加载中，请稍候…</div>
    </div>

    <div class="card rise rise-2">
      <div class="card-head"><span class="card-icon">✎</span><span class="field-label" style="margin:0">需求说明</span><span class="counter">{{ form.description.length }}/500</span></div>
      <textarea v-model="form.description" class="textarea" placeholder="说说具体需求，例如：三室两厅日常保洁，有宠物，希望自带工具" maxlength="500"></textarea>
      <div class="tool-row">
        <button class="tool" @click="toast('可用输入法语音输入转文字')">🎤 语音输入</button>
        <button class="tool" @click="toast('图片上传即将开放')">🖼 上传图片</button>
      </div>
    </div>

    <div class="card rise rise-3">
      <div class="card-head"><span class="card-icon">¥</span><span class="field-label" style="margin:0">薪资预算（元）</span></div>
      <input v-model="form.amount" class="input" type="number" min="1" placeholder="例如 80" />
      <div class="quick-row">
        <button v-for="v in [50, 80, 120, 200]" :key="v" class="quick" :class="{ on: form.amount === String(v) }" @click="form.amount = String(v)">¥{{ v }}</button>
      </div>

      <div class="field-label" style="margin-top:18px">服务地址</div>
      <button class="address-btn" @click="pickAddress">
        <span class="pin">⌖</span>
        <span>{{ form.address || '点击使用地图定位（精确到门牌号）' }}</span>
        <span class="addr-arrow">›</span>
      </button>

      <div class="field-label" style="margin-top:18px">匹配距离</div>
      <BottomSelect v-model="form.matchRadius" :options="radiusOptions" label="匹配距离" placeholder="选择匹配距离" />
      <div class="field-note">只在该范围内为您匹配持证师傅</div>

      <div class="field-label" style="margin-top:18px">需求有效期</div>
      <BottomSelect v-model="form.validHours" :options="validHoursOptions" label="需求有效期" placeholder="选择有效期" />
      <div class="field-note">到期未接单将自动下架，不影响已接单服务</div>

      <div class="field-label" style="margin-top:18px">上门日期（可选）</div>
      <input v-model="form.serviceAt" class="input" type="date" />
    </div>

    <div class="dock">
      <button class="btn-primary" :disabled="busy" @click="submit">{{ busy ? '正在智能匹配…' : '✦ 发布并智能匹配' }}</button>
      <div class="dock-note">发布即享平台托管，服务完成再结算</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import BottomSelect from '@/components/BottomSelect.vue';
import { getLocation } from '@/utils/geo';
import { loadServiceTypes, serviceTypeNames } from '@/utils/serviceTypes';
import { showToast } from '@/utils/toast';

const route = useRoute();
const router = useRouter();
const templates = ref<string[]>([]);
const radiusOptions = [
  { value: 1000, label: '1 公里内' },
  { value: 3000, label: '3 公里内' },
  { value: 5000, label: '5 公里内' },
  { value: 10000, label: '10 公里内' },
  { value: 20000, label: '20 公里内' },
];
const validHoursOptions = [
  { value: 24, label: '24 小时' },
  { value: 48, label: '48 小时' },
  { value: 72, label: '72 小时（推荐）' },
  { value: 168, label: '7 天' },
];
const form = reactive({
  serviceType: '',
  description: '',
  amount: '',
  address: '',
  lat: 0,
  lng: 0,
  matchRadius: 5000,
  validHours: 72,
  serviceAt: '',
});
const busy = ref(false);
const preferredWorkerId = ref<number | null>(null);
const pickedWorker = ref('');

function toast(msg: string, kind: 'info' | 'success' | 'error' = 'info') {
  showToast(msg, kind);
}

function clearPicked() {
  preferredWorkerId.value = null;
  pickedWorker.value = '';
}

onMounted(async () => {
  const wId = Number(route.query.workerId || 0);
  if (wId > 0) {
    preferredWorkerId.value = wId;
    pickedWorker.value = String(route.query.workerName || `师傅 #${wId}`);
  }
  try {
    const list = await loadServiceTypes();
    templates.value = serviceTypeNames(list);
    const wanted = (route.query.skill || route.query.serviceType) as string;
    if (wanted && templates.value.indexOf(wanted) >= 0) form.serviceType = wanted;
  } catch {
    toast('服务类型加载失败，请稍后重试', 'error');
  }
});

/** 地图选点：WEB 端用浏览器定位 + 地址由用户填写（精确门牌号由用户补充）。 */
async function pickAddress() {
  try {
    const loc = await getLocation();
    form.lat = loc.lat;
    form.lng = loc.lng;
    const geo = await api.geocode(`${loc.lat},${loc.lng}`).catch(() => null);
    form.address = geo?.address || `定位坐标 ${loc.lat.toFixed(4)},${loc.lng.toFixed(4)}`;
    toast('已获取位置，请补充门牌号', 'success');
  } catch (e) {
    toast((e as Error).message || '定位失败', 'error');
  }
}

async function submit() {
  if (busy.value) return;
  if (!form.serviceType) return toast('请选择服务类型', 'error');
  if (!form.amount || Number(form.amount) <= 0) return toast('请填写预算', 'error');
  if (!form.lat) return toast('请选择服务地址', 'error');
  busy.value = true;
  try {
    await api.publishLead({
      serviceType: form.serviceType,
      description: form.description,
      amount: Number(form.amount),
      address: form.address,
      latitude: form.lat,
      longitude: form.lng,
      matchRadius: form.matchRadius,
      validHours: form.validHours,
      serviceAt: form.serviceAt ? new Date(form.serviceAt).toISOString() : undefined,
      ...(preferredWorkerId.value ? { preferredWorkerId: preferredWorkerId.value } : {}),
    });
    toast(preferredWorkerId.value ? '已发送给指定师傅确认' : '发布成功，正在为您智能匹配', 'success');
    router.push('/orders');
  } catch (e) {
    toast((e as Error).message || '发布失败', 'error');
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.page-head { margin-bottom: 12px; }
.picked-card { border-color: var(--brand); background: var(--brand-wash); }
.picked-name { font-size: 17px; font-weight: 700; color: var(--brand-dark); margin: 4px 0; }
.picked-cancel { border: 1px solid var(--border-strong); background: #fff; border-radius: var(--r-pill); padding: 6px 12px; font-size: 12px; white-space: nowrap; }
.steps { display: flex; align-items: center; padding: 14px 18px; margin-bottom: 14px; background: #fff; border: 1px solid var(--border); border-radius: var(--r-lg); box-shadow: var(--shadow-1); }
.step { display: flex; align-items: center; font-size: 12px; color: var(--muted); white-space: nowrap; }
.step-n { width: 22px; height: 22px; border-radius: 50%; background: #f2efe9; color: var(--muted); display: inline-flex; align-items: center; justify-content: center; font-size: 11px; margin-right: 6px; }
.step.active { color: var(--brand-dark); font-weight: 700; }
.step.active .step-n { background: var(--brand); color: #fff; }
.step-line { flex: 1; height: 1px; background: var(--border); margin: 0 8px; }
.card-head { display: flex; align-items: center; margin-bottom: 14px; }
.card-icon { width: 26px; height: 26px; border-radius: 8px; background: var(--brand-soft); color: var(--brand-dark); display: inline-flex; align-items: center; justify-content: center; font-size: 13px; margin-right: 8px; }
.counter { margin-left: auto; font-size: 12px; color: var(--muted); }
.template-list { display: flex; flex-wrap: wrap; gap: 10px; }
.template { padding: 9px 16px; border: 1px solid var(--border-strong); border-radius: var(--r-pill); background: #fff; color: var(--text-soft); font-size: 14px; transition: all var(--dur) var(--ease); }
.template:hover { border-color: var(--brand); color: var(--brand); }
.template.active { background: var(--brand); border-color: var(--brand); color: #fff; font-weight: 600; box-shadow: var(--shadow-brand); }
.tool-row { display: flex; gap: 22px; margin-top: 12px; }
.tool { border: 0; background: transparent; color: var(--brand); cursor: pointer; padding: 0; font-size: 13px; }
.quick-row { display: flex; gap: 8px; margin-top: 10px; }
.quick { flex: 1; border: 1px solid var(--border); border-radius: var(--r-pill); background: #fff; color: var(--text-soft); font-size: 12px; padding: 6px 0; transition: all var(--dur) var(--ease); }
.quick.on { border-color: var(--brand); background: var(--brand-soft); color: var(--brand-dark); font-weight: 700; }
.address-btn { width: 100%; display: flex; align-items: center; text-align: left; padding: 13px 14px; border: 1px dashed var(--brand); border-radius: var(--r-md); background: var(--brand-wash); color: var(--text); font-size: 14px; }
.address-btn .pin { color: var(--brand); font-size: 18px; margin-right: 8px; }
.address-btn .addr-arrow { margin-left: auto; color: var(--brand); font-size: 20px; }
.field-note { margin-top: 6px; font-size: 12px; color: var(--muted); }
</style>
