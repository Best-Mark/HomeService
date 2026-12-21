<template>
  <div>
    <h2 class="page-title">订单管理</h2>
    <div class="stat-card">
      <el-alert type="info" :closable="false" show-icon
        title="订单数据接入说明" description="订单列表接口 GET /api/orders/mine（用户维度）。运营全量列表与调度看板将在下一迭代接入 geo 分布视图。" />
      <div style="margin-top: 20px">
        <el-button type="primary" @click="loadMine">加载我的订单</el-button>
      </div>
      <el-table :data="orders" style="width: 100%; margin-top: 20px" v-loading="loading">
        <el-table-column prop="orderNo" label="订单号" />
        <el-table-column prop="serviceType" label="服务类型" />
        <el-table-column prop="amount" label="金额" />
        <el-table-column prop="status" label="状态" />
        <el-table-column prop="createdAt" label="创建时间" />
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import http from '@/api';

const orders = ref<any[]>([]);
const loading = ref(false);

async function loadMine() {
  loading.value = true;
  try {
    orders.value = await http.get('/orders/mine');
  } finally {
    loading.value = false;
  }
}
</script>
