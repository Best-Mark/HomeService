<template>
  <div>
    <h2 class="page-title">系统配置</h2>
    <div class="stat-card">
      <el-alert type="info" :closable="false" show-icon
        title="配置唯一真相源" description="所有业务参数存库，改完即时生效无需发版；启动自愈只补缺失项，不覆盖已改值。服务分类请在「服务分类」页管理。" />
      <el-table :data="configs" style="width: 100%; margin-top: 20px">
        <el-table-column prop="key" label="配置键" width="260" />
        <el-table-column prop="description" label="说明" />
        <el-table-column prop="value" label="当前值" min-width="260">
          <template #default="{ row }">
            <el-input v-model="row.value" size="small" />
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
  { key: 'max_concurrent_orders', description: '师傅进行中订单上限' },
  { key: 'retention_days', description: '商单质保金冻结天数' },
  { key: 'insurance_enabled', description: '商单强制投保开关' },
  { key: 'leader_commission_rate', description: '领班管理提成比例 %' },
  { key: 'order_auto_confirm_hours', description: '待验收订单超时自动确认（小时）' },
  { key: 'lead_ttl_hours', description: '发布需求默认有效期（小时）' },
  { key: 'direct_confirm_hours', description: '指定师傅确认订单超时（小时），超时转用户决策' },
  { key: 'direct_decision_hours', description: '指定单被拒/超时后用户决策超时（小时），不选自动取消退款' },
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
