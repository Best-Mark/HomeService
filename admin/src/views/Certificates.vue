<template>
  <div>
    <h2 class="page-title">结业证书</h2>
    <div class="stat-card">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="技能认可以证书为准"
        description="按培训工种批量发码给机构分发；师傅注册时技能自动取证书工种，不能自行添加未培训技能。已核销证书不可作废。"
      />

      <h3 class="block-title">批量发码</h3>
      <el-form :model="form" label-width="100px" class="issue-form">
        <el-form-item label="培训机构">
          <el-select v-model="form.institutionId" filterable clearable placeholder="选择机构账号" style="width: 100%">
            <el-option
              v-for="item in institutions"
              :key="item.id"
              :label="`${item.nickname || item.username || '机构'}（#${item.id}）`"
              :value="item.id"
            />
          </el-select>
          <div class="hint">若列表为空，可在下方直接填写机构账号的用户 ID</div>
        </el-form-item>
        <el-form-item label="机构用户 ID">
          <el-input v-model.number="manualInstitutionId" type="number" min="1" placeholder="选填，填写后优先采用" />
        </el-form-item>
        <el-form-item label="培训工种">
          <el-select v-model="form.skills" multiple filterable placeholder="可多选，仅已开放分类可选" style="width: 100%">
            <el-option v-for="item in serviceTypes" :key="item.key" :label="item.name" :value="item.key" />
          </el-select>
        </el-form-item>
        <el-form-item label="发证数量">
          <el-input-number v-model="form.count" :min="1" :max="200" />
        </el-form-item>
        <el-form-item label="考核成绩">
          <el-input-number v-model="form.score" :min="60" :max="100" />
          <span class="hint">留空默认 100 分</span>
        </el-form-item>
        <el-form-item label="学员姓名">
          <el-input v-model="form.traineeName" placeholder="选填，通用码可留空" />
        </el-form-item>
        <el-form-item label="学员手机">
          <el-input v-model="form.traineePhone" placeholder="选填，填写后绑定手机号（实名码）" />
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            :loading="issuing"
            :disabled="issuing || (!form.institutionId && !manualInstitutionId) || !form.skills.length"
            @click="issueBatch"
          >生成证书码</el-button>
        </el-form-item>
      </el-form>

      <div v-if="batch" class="batch-result">
        <div class="batch-head">
          <strong>批次 {{ batch.batchNo }} · {{ batch.count }} 张 · {{ batch.skills.join('、') }}</strong>
          <el-button link type="primary" @click="copyCodes">复制全部码</el-button>
          <el-button link type="primary" @click="downloadCsv">导出 CSV</el-button>
        </div>
        <div class="code-list">
          <code v-for="code in batch.codes" :key="code">{{ code }}</code>
        </div>
      </div>
    </div>

    <div class="stat-card" style="margin-top: 16px">
      <h3 class="block-title">证书列表</h3>
      <div class="filters">
        <el-select v-model="query.institutionId" clearable filterable placeholder="全部机构" style="width: 220px">
          <el-option
            v-for="item in institutions"
            :key="item.id"
            :label="`${item.nickname || item.username || '机构'}（#${item.id}）`"
            :value="item.id"
          />
        </el-select>
        <el-input v-model="query.batchNo" clearable placeholder="批次号" style="width: 180px" />
        <el-select v-model="query.status" clearable placeholder="全部状态" style="width: 140px">
          <el-option label="未核销" :value="0" />
          <el-option label="已核销" :value="1" />
          <el-option label="已作废" :value="2" />
        </el-select>
        <el-button type="primary" :disabled="loading" @click="load">查询</el-button>
      </div>
      <el-table :data="certs" v-loading="loading" style="width: 100%; margin-top: 16px" size="small">
        <el-table-column prop="code" label="证书码" width="180" />
        <el-table-column label="机构" width="150">
          <template #default="{ row }">{{ institutionName(row.institutionId) }}</template>
        </el-table-column>
        <el-table-column prop="traineeName" label="学员" width="120" />
        <el-table-column label="认可工种" min-width="180">
          <template #default="{ row }">
            <el-tag v-for="skill in row.skills || []" :key="skill" size="small" style="margin-right: 6px">{{ skill }}</el-tag>
            <span v-if="!(row.skills || []).length" class="hint">历史证书（未绑定工种）</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="issuedAt" label="发证日期" width="120" />
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button
              link
              type="danger"
              :disabled="revoking === row.id || row.status !== 0"
              :loading="revoking === row.id"
              @click="revoke(row)"
            >作废</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { api } from '@/api';

interface BatchResult {
  batchNo: string;
  count: number;
  codes: string[];
  skills: string[];
}

const institutions = ref<any[]>([]);
const serviceTypes = ref<any[]>([]);
const certs = ref<any[]>([]);
const loading = ref(false);
const issuing = ref(false);
const revoking = ref<number | null>(null);
const manualInstitutionId = ref<number | null>(null);
const batch = ref<BatchResult | null>(null);
const form = reactive({
  institutionId: null as number | null,
  skills: [] as string[],
  count: 10,
  score: null as number | null,
  traineeName: '',
  traineePhone: '',
});
const query = reactive({ institutionId: null as number | null, batchNo: '', status: null as number | null });

function statusText(status: number) {
  return status === 1 ? '已核销' : status === 2 ? '已作废' : '未核销';
}
function statusType(status: number) {
  return status === 1 ? 'success' : status === 2 ? 'info' : 'warning';
}
function institutionName(id: number) {
  const found = institutions.value.find((item) => item.id === id);
  return found ? (found.nickname || found.username || `机构#${id}`) : `机构#${id}`;
}

async function loadMeta() {
  try {
    const [orgs, types] = await Promise.all([api.institutions(), api.serviceTypes()]);
    institutions.value = orgs || [];
    serviceTypes.value = (types || []).filter((item: any) => item.enabled !== false);
  } catch (e) {
    ElMessage.error(`机构/工种加载失败：${(e as Error).message}`);
  }
}

async function load() {
  loading.value = true;
  try {
    const params: any = { limit: 200 };
    if (query.institutionId) params.institutionId = query.institutionId;
    if (query.batchNo.trim()) params.batchNo = query.batchNo.trim();
    if (query.status != null) params.status = query.status;
    certs.value = (await api.listCertificates(params)) || [];
  } catch (e) {
    ElMessage.error(`证书列表加载失败：${(e as Error).message}`);
  } finally {
    loading.value = false;
  }
}

/** 批量发码：按钮 loading + disabled + issuing 守卫成对防重入。 */
async function issueBatch() {
  if (issuing.value) return;
  const institutionId = manualInstitutionId.value || form.institutionId;
  if (!institutionId || !form.skills.length) {
    ElMessage.warning('请选择机构和培训工种');
    return;
  }
  issuing.value = true;
  try {
    const payload: any = {
      institutionId,
      skills: form.skills,
      count: form.count,
    };
    if (form.score != null) payload.score = form.score;
    if (form.traineeName.trim()) payload.traineeName = form.traineeName.trim();
    if (form.traineePhone.trim()) payload.traineePhone = form.traineePhone.trim();
    const result = await api.batchIssueCertificates(payload);
    batch.value = result;
    ElMessage.success(`已生成 ${result.count} 张证书码，请分发给结业学员`);
    await load();
  } catch (e) {
    ElMessage.error(`生成失败：${(e as Error).message}`);
  } finally {
    issuing.value = false;
  }
}

async function copyCodes() {
  if (!batch.value) return;
  try {
    await navigator.clipboard.writeText(batch.value.codes.join('\n'));
    ElMessage.success('已复制全部证书码');
  } catch {
    ElMessage.error('复制失败，请手动选择证书码');
  }
}

function downloadCsv() {
  const current = batch.value;
  if (!current) return;
  const rows = [
    ['证书码', '培训工种', '机构ID', '学员', '发证日期'],
    ...current.codes.map((code) => [
      code,
      current.skills.join('|'),
      String(manualInstitutionId.value || form.institutionId || ''),
      form.traineeName || '',
      new Date().toISOString().slice(0, 10),
    ]),
  ];
  const csv = '\ufeff' + rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `结业证书_${current.batchNo}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

async function revoke(row: any) {
  if (revoking.value !== null) return;
  revoking.value = row.id;
  try {
    await ElMessageBox.confirm(`作废证书「${row.code}」？作废后学员无法用它认证。`, '作废证书', { type: 'warning' });
    await api.revokeCertificate(row.id);
    ElMessage.success('已作废');
    await load();
  } catch (e) {
    const msg = (e as Error).message;
    if (msg && msg !== 'cancel' && msg !== 'close') ElMessage.error(`作废失败：${msg}`);
  } finally {
    revoking.value = null;
  }
}

onMounted(async () => {
  await loadMeta();
  await load();
});
</script>

<style scoped>
.block-title { font-size: 15px; margin: 20px 0 4px; }
.issue-form { max-width: 620px; margin-top: 12px; }
.hint { color: #909399; font-size: 12px; line-height: 1.6; }
.batch-result { margin-top: 12px; padding: 14px; background: #f5faf8; border: 1px solid #d8ece4; border-radius: 6px; }
.batch-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }
.code-list { display: flex; flex-wrap: wrap; gap: 8px; max-height: 180px; overflow-y: auto; }
.code-list code { background: #fff; border: 1px solid #e4e7ed; border-radius: 4px; padding: 4px 8px; font-size: 12px; }
.filters { display: flex; gap: 10px; margin-top: 12px; flex-wrap: wrap; }
</style>
