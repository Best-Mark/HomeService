<template>
  <div>
    <h2 class="page-title">系统配置</h2>
    <div class="stat-card">
      <el-alert type="info" :closable="false" show-icon
        title="配置唯一真相源" description="所有业务参数存库，改完即时生效无需发版；启动自愈只补缺失项，不覆盖已改值。" />
      <el-table :data="configs" style="width: 100%; margin-top: 20px">
        <el-table-column prop="key" label="配置键" width="260" />
        <el-table-column prop="description" label="说明" />
        <el-table-column prop="value" label="当前值" min-width="260">
          <template #default="{ row }">
            <el-input
              v-model="row.value"
              size="small"
              :type="row.key === 'service_types' ? 'textarea' : 'text'"
              :autosize="row.key === 'service_types' ? { minRows: 3, maxRows: 8 } : false"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button link type="primary" @click="save(row)">保存</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { api } from '@/api';

const configs = ref<any[]>([]);
const keys = [
  { key: 'commission_rate', description: '平台佣金比例 %' },
  { key: 'lbs_fence_radius_m', description: '上门签到围栏半径（米）' },
  { key: 'lbs_default_radius_m', description: '抢单大厅默认距离（米）' },
  { key: 'service_types', description: '服务类型目录 JSON（客户/师傅/C端共用）' },
  { key: 'max_concurrent_orders', description: '师傅进行中订单上限' },
  { key: 'retention_days', description: '商单质保金冻结天数' },
  { key: 'insurance_enabled', description: '商单强制投保开关' },
  { key: 'leader_commission_rate', description: '领班管理提成比例 %' },
  { key: 'order_auto_confirm_hours', description: '待验收订单超时自动确认（小时）' },
  { key: 'lead_ttl_hours', description: '发布需求默认有效期（小时）' },
];

async function load() {
  const rows = [];
  for (const k of keys) {
    const value = await api.getConfig(k.key);
    rows.push({ ...k, value: value ?? '' });
  }
  configs.value = rows;
}

async function save(row: any) {
  await api.setConfig(row.key, row.value);
  ElMessage.success('已保存');
}

load();
</script>
