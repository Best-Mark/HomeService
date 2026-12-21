<template>
  <div>
    <h2 class="page-title">系统更新</h2>
    <el-alert type="warning" :closable="false" show-icon style="margin-bottom:20px"
      title="高危操作" description="更新会拉取代码、重新安装依赖并构建前后端，完成后自动重启服务。请确保在维护时段操作，并已备份数据库。" />

    <el-row :gutter="20">
      <el-col :span="12">
        <div class="stat-card">
          <h3 style="margin:0 0 16px">版本信息</h3>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="当前版本">{{ status.currentVersion || '—' }}</el-descriptions-item>
            <el-descriptions-item label="最新版本">
              <span v-if="latest">{{ latest }}</span>
              <span v-else class="muted">未检查</span>
              <el-tag v-if="hasUpdate" type="warning" size="small" style="margin-left:8px">有新版本</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="仓库">{{ status.repo || '未配置' }}</el-descriptions-item>
            <el-descriptions-item label="分支">{{ status.branch }}</el-descriptions-item>
            <el-descriptions-item label="更新开关">
              <el-tag :type="status.enabled ? 'success' : 'info'" size="small">{{ status.enabled ? '已开启' : '已关闭' }}</el-tag>
            </el-descriptions-item>
          </el-descriptions>

          <div class="btn-row">
            <el-button :loading="checking" @click="check">检查版本</el-button>
            <el-button type="primary" :loading="updating" :disabled="!status.enabled || status.busy" @click="confirmUpdate">
              执行更新
            </el-button>
          </div>
          <p v-if="checkNote" class="muted note">{{ checkNote }}</p>
          <p v-if="!status.enabled" class="muted note">服务端 UPDATE_ENABLED=false，需在 .env 开启并配置 UPDATE_TOKEN 后才可执行。</p>
        </div>
      </el-col>
      <el-col :span="12">
        <div class="stat-card">
          <div class="row between" style="margin-bottom:12px">
            <h3 style="margin:0">更新日志</h3>
            <el-button size="small" @click="loadLogs">刷新</el-button>
          </div>
          <el-table :data="logs" v-loading="logsLoading" style="width:100%" max-height="360">
            <el-table-column prop="createdAt" label="时间" width="150">
              <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="90">
              <template #default="{ row }"><el-tag size="small" :type="tagType(row.status)">{{ row.status }}</el-tag></template>
            </el-table-column>
            <el-table-column prop="message" label="说明" />
          </el-table>
        </div>
      </el-col>
    </el-row>

    <div class="stat-card" v-if="lastResult" style="margin-top:20px">
      <h3 style="margin:0 0 12px">上次更新结果</h3>
      <el-timeline>
        <el-timeline-item
          v-for="s in lastResult.steps"
          :key="s.step"
          :timestamp="`${s.seconds}s`"
          :color="s.status === 'ok' ? '#1a9c7a' : s.status === 'failed' ? '#e5484d' : '#f5a623'"
        >
          <b>{{ s.step }}</b> — {{ s.status }}
          <div class="muted detail">{{ s.detail }}</div>
        </el-timeline-item>
      </el-timeline>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { api } from '@/api';

const status = ref<any>({ currentVersion: '', repo: '', branch: 'main', enabled: false, busy: false });
const latest = ref('');
const hasUpdate = ref(false);
const checkNote = ref('');
const checking = ref(false);
const updating = ref(false);
const logs = ref<any[]>([]);
const logsLoading = ref(false);

const lastResult = computed(() => status.value?.lastResult ?? null);

async function loadStatus() {
  status.value = await api.updateStatus();
}

async function loadLogs() {
  logsLoading.value = true;
  try {
    logs.value = await api.systemLogs('update');
  } finally {
    logsLoading.value = false;
  }
}

async function check() {
  checking.value = true;
  checkNote.value = '';
  try {
    const res = await api.checkUpdate();
    latest.value = res.latest || '';
    hasUpdate.value = res.hasUpdate;
    if (res.note) checkNote.value = res.note;
    else if (!res.latest) checkNote.value = '远端暂无发布版本';
    else ElMessage.success(hasUpdate.value ? '发现新版本' : '当前已是最新版本');
  } catch (e) {
    checkNote.value = (e as Error).message || '检查失败';
  } finally {
    checking.value = false;
  }
}

async function confirmUpdate() {
  try {
    await ElMessageBox.prompt(
      '更新将拉取代码、重装依赖、构建前后端并自动重启服务。请输入服务端 UPDATE_TOKEN 以确认：',
      '确认执行系统更新',
      { confirmButtonText: '开始更新', cancelButtonText: '取消', inputType: 'password', inputPlaceholder: 'UPDATE_TOKEN' },
    ).then(async ({ value }) => {
      updating.value = true;
      try {
        const res = await api.runUpdate(value);
        if (res.status === 'success') {
          ElMessage.success('更新成功，服务将在几秒后重启');
        } else {
          ElMessage.error('更新失败，请查看更新日志');
        }
        await Promise.all([loadStatus(), loadLogs()]);
      } catch (e) {
        ElMessage.error((e as Error).message || '更新失败');
      } finally {
        updating.value = false;
      }
    }).catch(() => { /* 用户取消 */ });
  } catch { /* 对话框异常 */ }
}

function formatTime(t: string) {
  return t ? new Date(t).toLocaleString('zh-CN') : '—';
}
function tagType(s: string) {
  return (['success', 'ok'].includes(s) ? 'success' : ['failed', 'error'].includes(s) ? 'danger' : ['running'].includes(s) ? 'warning' : 'info') as any;
}

onMounted(() => { loadStatus(); loadLogs(); });
</script>

<style scoped>
h3 { color: #1f2430; }
.muted { color: #8a8f99; font-size: 12px; }
.btn-row { display: flex; gap: 12px; margin-top: 20px; }
.note { margin-top: 12px; }
.detail { white-space: pre-wrap; word-break: break-all; max-height: 80px; overflow: auto; }
</style>
