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
            <el-descriptions-item label="提现门槛/频次">withdraw_min_amount / withdraw_daily_limit</el-descriptions-item>
          </el-descriptions>
        </div>
      </el-col>
    </el-row>

    <div class="stat-card section">
      <div class="row between">
        <h3>师傅提现审核</h3>
        <el-radio-group v-model="filter" @change="load">
          <el-radio-button :value="undefined">全部</el-radio-button>
          <el-radio-button :value="0">待审核</el-radio-button>
          <el-radio-button :value="1">已打款</el-radio-button>
          <el-radio-button :value="2">已驳回</el-radio-button>
        </el-radio-group>
      </div>
      <el-table :data="rows" v-loading="loading" style="width: 100%; margin-top: 14px">
        <el-table-column prop="withdrawalNo" label="单号" width="170" />
        <el-table-column label="金额" width="110">
          <template #default="{ row }">¥{{ row.amount }}</template>
        </el-table-column>
        <el-table-column label="收款方式" width="110">
          <template #default="{ row }">{{ targetLabel(row.target) }}</template>
        </el-table-column>
        <el-table-column label="账户" min-width="180">
          <template #default="{ row }">{{ row.account }} · {{ row.accountName }}</template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 0 ? 'warning' : row.status === 1 ? 'success' : 'info'">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="requestedAt" label="申请时间" width="180" />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="detail(row)">详情</el-button>
            <template v-if="row.status === 0">
              <el-button link type="success" @click="approve(row)">确认打款</el-button>
              <el-button link type="danger" @click="reject(row)">驳回</el-button>
            </template>
          </template>
        </el-table-column>
      </el-table>
      <div v-if="!rows.length && !loading" class="muted center">暂无提现申请</div>
    </div>

    <el-dialog v-model="dialogVisible" title="提现详情" width="520px">
      <el-descriptions :column="1" border v-if="current">
        <el-descriptions-item label="单号">{{ current.withdrawalNo }}</el-descriptions-item>
        <el-descriptions-item label="金额">¥{{ current.amount }}</el-descriptions-item>
        <el-descriptions-item label="收款方式">{{ targetLabel(current.target) }}</el-descriptions-item>
        <el-descriptions-item label="完整账号">{{ current.fullAccount }}</el-descriptions-item>
        <el-descriptions-item label="开户行">{{ current.bankName || '—' }}</el-descriptions-item>
        <el-descriptions-item label="收款人">{{ current.accountName }}</el-descriptions-item>
        <el-descriptions-item label="备注">{{ current.remark || '—' }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { api } from '@/api';

const batch = ref('');
const filter = ref<number | undefined>(undefined);
const rows = ref<any[]>([]);
const loading = ref(false);
const dialogVisible = ref(false);
const current = ref<any>(null);

const TARGETS: Record<string, string> = { wechat: '微信零钱', alipay: '支付宝', bank: '银行卡' };
function targetLabel(value: string) { return TARGETS[value] || value; }
function statusLabel(status: number) { return status === 0 ? '待审核' : status === 1 ? '已打款' : '已驳回'; }

async function release() {
  if (!batch.value) return;
  const res = await api.releaseRetention(batch.value);
  ElMessage.success(`已释放 ${res.released} 笔`);
}

async function load() {
  loading.value = true;
  try { rows.value = await api.withdrawals(filter.value); }
  catch (e) { ElMessage.error((e as Error).message || '提现列表加载失败'); }
  finally { loading.value = false; }
}
onMounted(load);

async function detail(row: any) {
  try {
    current.value = await api.withdrawalDetail(row.id);
    dialogVisible.value = true;
  } catch (e) { ElMessage.error((e as Error).message || '详情加载失败'); }
}

async function approve(row: any) {
  try {
    await api.approveWithdrawal(row.id, '后台确认打款');
    ElMessage.success('已确认打款');
    await load();
  } catch (e) { ElMessage.error((e as Error).message || '操作失败'); }
}

async function reject(row: any) {
  try {
    const { value } = await ElMessageBox.prompt('请输入驳回原因', '驳回提现', {
      confirmButtonText: '确认驳回', cancelButtonText: '取消', inputPlaceholder: '如：账户信息有误',
    });
    await api.rejectWithdrawal(row.id, value || '账户信息有误');
    ElMessage.success('已驳回并释放额度');
    await load();
  } catch (e) {
    if ((e as Error).message !== 'cancel') ElMessage.error((e as Error).message || '操作失败');
  }
}
</script>

<style scoped>
h3 { margin: 0 0 12px; }
.muted { color: #8a8f99; font-size: 14px; }
.section { margin-top: 20px; }
.row { display: flex; align-items: center; }
.between { justify-content: space-between; }
.center { text-align: center; padding: 24px 0; }
</style>
