<template>
  <div>
    <h2 class="page-title">财务结算</h2>
    <el-row :gutter="20">
      <el-col :span="12">
        <div class="stat-card">
          <h3>质保金释放</h3>
          <p class="muted">商单完工后冻结尾款，无投诉到期释放（默认 30 天）</p>
          <el-input v-model="batch" placeholder="冻结批次号，如 RET-30D-HSXXXX" style="margin: 16px 0" />
          <el-button type="primary" @click="release">释放质保金</el-button>
        </div>
      </el-col>
      <el-col :span="12">
        <div class="stat-card">
          <h3>分账规则</h3>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="平台佣金">从系统配置 commission_rate 读取</el-descriptions-item>
            <el-descriptions-item label="领班提成">从 leader_commission_rate 读取</el-descriptions-item>
            <el-descriptions-item label="队员结算">按出勤工时均分</el-descriptions-item>
            <el-descriptions-item label="质保金">retention_days 天后释放</el-descriptions-item>
          </el-descriptions>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { api } from '@/api';

const batch = ref('');

async function release() {
  if (!batch.value) return;
  const res = await api.releaseRetention(batch.value);
  ElMessage.success(`已释放 ${res.released} 笔`);
}
</script>

<style scoped>
h3 { margin: 0 0 12px; }
.muted { color: #8a8f99; font-size: 14px; }
</style>
