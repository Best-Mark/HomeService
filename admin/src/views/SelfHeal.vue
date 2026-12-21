<template>
  <div>
    <h2 class="page-title">自愈状态</h2>
    <el-alert type="info" :closable="false" show-icon style="margin-bottom:20px"
      title="自愈机制" description="启动即幂等修复；运行中每 30 分钟自动补漏；管理员可手动触发。只补缺失，绝不覆盖已改配置。" />

    <el-row :gutter="20">
      <el-col :span="16">
        <div class="stat-card">
          <div class="row between" style="margin-bottom:16px">
            <h3 style="margin:0">最近一次自愈</h3>
            <el-button type="primary" :loading="healing" @click="healNow">立即自愈</el-button>
          </div>
          <template v-if="lastHeal">
            <div class="muted">执行时间：{{ formatTime(lastHeal.createdAt) }}</div>
            <el-tag :type="lastHeal.status === 'success' ? 'success' : 'warning'" style="margin-top:8px">
              {{ statusText(lastHeal.status) }}
            </el-tag>
            <div style="margin-top:12px">{{ lastHeal.message }}</div>
            <div v-if="checks.length" class="check-list">
              <div v-for="c in checks" :key="c.name" class="check-row">
                <el-tag size="small" :type="tagType(c.status)">{{ c.status }}</el-tag>
                <b>{{ c.name }}</b>
                <span class="muted">{{ c.detail }}</span>
              </div>
            </div>
          </template>
          <el-empty v-else description="暂无自愈记录" />
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-card">
          <h3 style="margin:0 0 12px">运行信息</h3>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="运行时长">{{ uptime }} 秒</el-descriptions-item>
            <el-descriptions-item label="当前时间">{{ now }}</el-descriptions-item>
          </el-descriptions>
        </div>
      </el-col>
    </el-row>

    <div class="stat-card" style="margin-top:20px">
      <div class="row between" style="margin-bottom:12px">
        <h3 style="margin:0">系统事件日志</h3>
        <el-button size="small" @click="load">刷新</el-button>
      </div>
      <el-table :data="logs" v-loading="loading" style="width:100%">
        <el-table-column prop="createdAt" label="时间" width="180">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column prop="kind" label="类型" width="100" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }"><el-tag size="small" :type="tagType(row.status)">{{ row.status }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="message" label="说明" />
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { api } from '@/api';

const loading = ref(false);
const healing = ref(false);
const health = ref<any>(null);
const logs = ref<any[]>([]);

const lastHeal = computed(() => health.value?.lastHeal ?? null);
const checks = computed(() => {
  const detail = lastHeal.value?.detail;
  if (!detail) return [];
  try { return JSON.parse(detail); } catch { return []; }
});
const uptime = computed(() => health.value?.uptimeSeconds ?? 0);
const now = computed(() => health.value?.now ?? '');

async function load() {
  loading.value = true;
  try {
    health.value = await api.systemHealth();
    logs.value = health.value.logs || [];
  } finally {
    loading.value = false;
  }
}

async function healNow() {
  if (healing.value) return;
  healing.value = true;
  try {
    const res = await api.triggerHeal();
    ElMessage.success(res.ok ? '自愈完成，全部检查通过' : '自愈完成，部分项需关注');
    await load();
  } catch (e) {
    ElMessage.error((e as Error).message || '自愈失败');
  } finally {
    healing.value = false;
  }
}

function formatTime(t: string) {
  return t ? new Date(t).toLocaleString('zh-CN') : '—';
}
function statusText(s: string) {
  return ({ success: '成功', partial: '部分修复', failed: '失败', running: '进行中', warning: '告警' } as Record<string, string>)[s] || s;
}
function tagType(s: string) {
  return (['success', 'ok', 'fixed'].includes(s) ? 'success' : ['failed', 'error'].includes(s) ? 'danger' : ['warning', 'partial'].includes(s) ? 'warning' : 'info') as any;
}

onMounted(load);
</script>

<style scoped>
h3 { color: #1f2430; }
.muted { color: #8a8f99; }
.check-list { margin-top: 12px; }
.check-row { display: flex; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid #f0f1f3; }
.check-row:last-child { border-bottom: 0; }
</style>
