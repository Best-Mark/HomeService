<template>
  <div>
    <h2 class="page-title">企业认证审核</h2>
    <div class="stat-card">
      <el-button type="primary" @click="load" style="margin-bottom: 20px">刷新列表</el-button>
      <el-table :data="companies" style="width: 100%" v-loading="loading">
        <el-table-column prop="name" label="企业名称" />
        <el-table-column prop="licenseNo" label="统一社会信用代码" />
        <el-table-column prop="billingCycle" label="账期">
          <template #default="{ row }">{{ ['即时', '月结', '季结'][row.billingCycle] }}</template>
        </el-table-column>
        <el-table-column prop="verified" label="认证状态">
          <template #default="{ row }">
            <el-tag :type="row.verified === 1 ? 'success' : row.verified === 2 ? 'danger' : 'warning'">
              {{ ['待审', '已认证', '驳回'][row.verified] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180">
          <template #default="{ row }">
            <el-button link type="success" @click="approve(row.id, 1)">通过</el-button>
            <el-button link type="danger" @click="approve(row.id, 2)">驳回</el-button>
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

const companies = ref<any[]>([]);
const loading = ref(false);

async function load() {
  loading.value = true;
  try {
    companies.value = await api.companies();
  } finally {
    loading.value = false;
  }
}

async function approve(id: number, verified: number) {
  await api.approveCompany(id, verified);
  ElMessage.success('已处理');
  load();
}

load();
</script>
