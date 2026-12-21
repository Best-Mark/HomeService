<template>
  <div class="page">
    <div class="card">
      <div class="field-label">服务类型</div>
      <div class="template-list">
        <button
          v-for="t in templates"
          :key="t"
          class="template"
          :class="{ active: form.serviceType === t }"
          @click="form.serviceType = t"
        >{{ t }}</button>
      </div>
    </div>

    <div class="card">
      <div class="field-label">需求说明</div>
      <textarea v-model="form.description" class="textarea" placeholder="说说具体需求，例如：三室两厅日常保洁，有宠物" maxlength="500"></textarea>
      <div class="tool-row">
        <button class="tool" @click="toast('可用输入法语音输入转文字')">🎤 语音输入</button>
        <button class="tool" @click="toast('图片上传待接入 OSS')">🖼 上传图片</button>
      </div>
    </div>

    <div class="card">
      <div class="field-label">薪资预算（元）</div>
      <input v-model="form.amount" class="input" type="number" min="1" placeholder="例如 80" />

      <div class="field-label" style="margin-top:14px">服务地址</div>
      <button class="address-btn" @click="pickAddress">{{ form.address || '点击使用地图定位（精确到门牌号）' }}</button>

      <div class="field-label" style="margin-top:14px">上门日期（可选）</div>
      <input v-model="form.serviceAt" class="input" type="date" />
    </div>

    <div class="dock">
      <button class="btn-primary" :disabled="busy" @click="submit">{{ busy ? '发布中…' : '发布并智能匹配' }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import { getLocation } from '@/utils/geo';

const router = useRouter();
const templates = ['日常保洁', '深度保洁', '开荒保洁', '家电清洗', '月嫂育儿', '老人陪护'];
const form = reactive({
  serviceType: '',
  description: '',
  amount: '',
  address: '',
  lat: 0,
  lng: 0,
  serviceAt: '',
});
const busy = ref(false);

function toast(msg: string) {
  alert(msg);
}

/** 地图选点：WEB 端用浏览器定位 + 地址由用户填写（精确门牌号由用户补充）。 */
async function pickAddress() {
  try {
    const loc = await getLocation();
    form.lat = loc.lat;
    form.lng = loc.lng;
    const geo = await api.geocode(`${loc.lat},${loc.lng}`).catch(() => null);
    form.address = geo?.address || `定位坐标 ${loc.lat.toFixed(4)},${loc.lng.toFixed(4)}`;
  } catch (e) {
    toast((e as Error).message || '定位失败');
  }
}

async function submit() {
  if (busy.value) return;
  if (!form.serviceType) return toast('请选择服务类型');
  if (!form.amount || Number(form.amount) <= 0) return toast('请填写预算');
  if (!form.lat) return toast('请选择服务地址');
  busy.value = true;
  try {
    await api.publishLead({
      serviceType: form.serviceType,
      description: form.description,
      amount: Number(form.amount),
      address: form.address,
      latitude: form.lat,
      longitude: form.lng,
      serviceAt: form.serviceAt ? new Date(form.serviceAt).toISOString() : undefined,
    });
    toast('发布成功，正在智能匹配');
    router.push('/orders');
  } catch (e) {
    toast((e as Error).message || '发布失败');
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.template-list { display: flex; flex-wrap: wrap; gap: 10px; }
.template {
  padding: 8px 16px;
  border: 0;
  border-radius: 18px;
  background: #f2f3f5;
  color: var(--text);
  font-size: 14px;
  cursor: pointer;
}
.template.active { background: var(--brand); color: #fff; }
.tool-row { display: flex; gap: 20px; margin-top: 12px; }
.tool { border: 0; background: transparent; color: var(--brand); cursor: pointer; padding: 0; font-size: 14px; }
.address-btn {
  width: 100%;
  text-align: left;
  padding: 12px;
  border: 1px dashed var(--border);
  border-radius: 10px;
  background: #fff;
  color: var(--text);
  cursor: pointer;
}
</style>
