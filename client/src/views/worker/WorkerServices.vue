<template>
  <div class="page">
    <div class="page-head rise">
      <div class="eyebrow">MY SERVICES</div>
      <h1 class="page-title">推广我的服务</h1>
      <p class="page-sub">把擅长的服务做成专属链接，发给客户就能直接下单</p>
    </div>

    <div class="card rise rise-1">
      <div class="row between">
        <div class="section-title" style="margin:0">我的服务</div>
        <button class="link" @click="openCreate">＋ 发布服务</button>
      </div>

      <div v-if="formOpen" class="form-box">
        <div class="field-label">服务名称</div>
        <input v-model="form.title" class="input" maxlength="60" placeholder="如：日常保洁 · 2小时" />
        <div class="field-label">服务类型</div>
        <BottomSelect
          v-model="form.serviceType"
          :options="serviceTypeOptionsRef"
          label="服务类型"
          placeholder="选择服务类型"
        />
        <div class="field-label">服务说明</div>
        <textarea v-model="form.description" class="input" rows="3" maxlength="500" placeholder="简单说明服务内容与亮点"></textarea>
        <div class="two-col">
          <div>
            <div class="field-label">价格（元）</div>
            <input v-model.number="form.price" class="input" type="number" min="0" step="0.01" />
          </div>
          <div>
            <div class="field-label">时长（小时）</div>
            <input v-model.number="form.durationHours" class="input" type="number" min="1" max="72" />
          </div>
        </div>
        <div class="field-label">封面图地址（可选）</div>
        <input v-model="form.coverUrl" class="input" placeholder="/uploads/xxx.jpg" />
        <div class="form-actions">
          <button class="btn-ghost" @click="formOpen = false">取消</button>
          <button class="btn-primary" :disabled="busy" @click="save">{{ busy ? '保存中…' : '保存服务' }}</button>
        </div>
      </div>

      <div v-if="!rows.length" class="empty">还没有推广服务，点「发布服务」创建第一条</div>
      <div v-for="row in rows" :key="row.id" class="service-card">
        <div class="row between">
          <div>
            <strong>{{ row.title }}</strong>
            <div class="muted">{{ row.serviceType }} · ¥{{ row.price }} · {{ row.durationHours }} 小时</div>
          </div>
          <span class="tag" :class="{ 'tag-warm': row.status === 0 }">{{ row.status === 1 ? '推广中' : '已下架' }}</span>
        </div>
        <p class="desc">{{ row.description || '尚未填写服务说明' }}</p>
        <div class="muted tiny">浏览 {{ row.viewCount }} 次 · 下单 {{ row.orderCount }} 次</div>
        <div class="share-box">
          <span class="share-url">{{ row.shareUrl }}</span>
          <button class="copy" @click="copy(row.shareUrl)">复制</button>
        </div>
        <div class="actions">
          <button class="act" @click="openEdit(row)">编辑</button>
          <button class="act" :disabled="busy" @click="toggle(row)">{{ row.status === 1 ? '下架' : '上架' }}</button>
          <button class="act danger" :disabled="busy" @click="remove(row)">删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { api } from '@/api';
import BottomSelect from '@/components/BottomSelect.vue';
import { loadServiceTypes, serviceTypeOptions } from '@/utils/serviceTypes';
import { showConfirm, showToast } from '@/utils/toast';

const serviceTypeOptionsRef = ref<Array<{ value: string; label: string }>>([]);
const rows = ref<any[]>([]);
const busy = ref(false);
const formOpen = ref(false);
const editingId = ref<number | null>(null);
const form = reactive<any>({
  title: '', serviceType: '', description: '', price: 0, durationHours: 1, coverUrl: '',
});

function resetForm() {
  editingId.value = null;
  Object.assign(form, { title: '', serviceType: '', description: '', price: 0, durationHours: 1, coverUrl: '' });
}
function openCreate() { resetForm(); formOpen.value = true; }
function openEdit(row: any) {
  editingId.value = row.id;
  Object.assign(form, {
    title: row.title, serviceType: row.serviceType, description: row.description || '',
    price: row.price, durationHours: row.durationHours, coverUrl: row.coverUrl || '',
  });
  if (row.serviceType && !serviceTypeOptionsRef.value.some((o) => o.value === row.serviceType)) {
    serviceTypeOptionsRef.value.push({ value: row.serviceType, label: row.serviceType });
  }
  formOpen.value = true;
}

async function load() {
  try { rows.value = await api.workerServices(); }
  catch (e) { showToast((e as Error).message || '服务加载失败', 'error'); }
}
async function loadTypes() {
  try {
    serviceTypeOptionsRef.value = serviceTypeOptions(await loadServiceTypes());
  } catch {
    showToast('服务类型加载失败，请稍后重试', 'error');
  }
}
onMounted(() => {
  void loadTypes();
  void load();
});

async function save() {
  if (busy.value) return;
  if (!form.title.trim() || !form.serviceType.trim()) return showToast('请填写服务名称和类型', 'error');
  if (!serviceTypeOptionsRef.value.some((o) => o.value === form.serviceType)) {
    return showToast('请选择服务类型', 'error');
  }
  busy.value = true;
  try {
    const payload = { ...form, title: form.title.trim(), serviceType: form.serviceType.trim() };
    if (editingId.value) await api.updateWorkerService(editingId.value, payload);
    else await api.createWorkerService(payload);
    showToast('服务已保存', 'success');
    formOpen.value = false;
    resetForm();
    await load();
  } catch (e) {
    showToast((e as Error).message || '保存失败', 'error');
  } finally { busy.value = false; }
}

async function toggle(row: any) {
  if (busy.value) return;
  busy.value = true;
  try {
    await api.setWorkerServiceStatus(row.id, row.status === 1 ? 0 : 1);
    showToast('状态已更新', 'success');
    await load();
  } catch (e) {
    showToast((e as Error).message || '状态更新失败', 'error');
  } finally { busy.value = false; }
}

async function remove(row: any) {
  if (busy.value) return;
  const ok = await showConfirm(`删除「${row.title}」后推广链接将失效，确认删除？`, '删除服务', '确认删除');
  if (!ok) return;
  busy.value = true;
  try {
    await api.removeWorkerService(row.id);
    showToast('服务已删除', 'success');
    await load();
  } catch (e) {
    showToast((e as Error).message || '删除失败', 'error');
  } finally { busy.value = false; }
}

async function copy(text: string) {
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
    else {
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    showToast('推广链接已复制', 'success');
  } catch {
    showToast('复制失败，请长按链接复制', 'error');
  }
}
</script>

<style scoped>
.link { border: 0; background: transparent; color: var(--brand); font-weight: 600; }
.form-box { margin-top: 12px; padding: 14px; background: var(--brand-wash); border: 1px solid #e2efe9; border-radius: var(--r-md); }
.two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.field-label { margin-top: 10px; font-size: 13px; color: var(--muted); }
.form-actions { display: flex; gap: 10px; margin-top: 14px; }
.form-actions button { flex: 1; }
.btn-ghost { border: 1px solid var(--border-strong); background: #fff; border-radius: var(--r-md); padding: 10px; }
.service-card { padding: 14px 0; border-top: 1px solid var(--border); }
.desc { font-size: 13px; color: var(--text-soft); margin: 8px 0; }
.share-box { display: flex; align-items: center; gap: 8px; margin-top: 8px; background: var(--bg); border-radius: var(--r-sm); padding: 7px 9px; }
.share-url { flex: 1; font-size: 11px; color: var(--muted); word-break: break-all; }
.copy { border: 0; background: var(--brand-soft); color: var(--brand-dark); border-radius: var(--r-sm); padding: 5px 9px; font-size: 12px; }
.actions { display: flex; gap: 8px; margin-top: 10px; }
.act { flex: 1; border: 1px solid var(--border-strong); background: #fff; border-radius: var(--r-md); padding: 8px; font-size: 13px; }
.act.danger { color: var(--danger); }
</style>
