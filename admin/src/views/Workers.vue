<template>
  <div>
    <h2 class="page-title">师傅管理</h2>
    <div class="stat-card">
      <el-alert type="info" :closable="false" show-icon
        title="供给侧质量" description="所有师傅必须持唯一结业证书码注册，一码一人。附近师傅查询接口 GET /api/workers/nearby?lat=&lng=&radius=" />
      <el-row :gutter="20" style="margin-top: 20px">
        <el-col :span="8">
          <el-input v-model.number="lat" placeholder="纬度" />
        </el-col>
        <el-col :span="8">
          <el-input v-model.number="lng" placeholder="经度" />
        </el-col>
        <el-col :span="8">
          <el-button type="primary" @click="load">查询附近师傅</el-button>
        </el-col>
      </el-row>
      <el-table :data="workers" style="width: 100%; margin-top: 20px" v-loading="loading">
        <el-table-column prop="name" label="姓名" />
        <el-table-column prop="rating" label="评分" />
        <el-table-column prop="distanceText" label="距离" />
        <el-table-column prop="completedOrders" label="完成单数" />
        <el-table-column label="技能">
          <template #default="{ row }">
            <el-tag v-for="s in row.skills" :key="s" size="small" style="margin-right: 6px">{{ s }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import http from '@/api';

const lat = ref(30.27);
const lng = ref(120.15);
const workers = ref<any[]>([]);
const loading = ref(false);

async function load() {
  loading.value = true;
  try {
    workers.value = await http.get('/workers/nearby', { params: { lat: lat.value, lng: lng.value, radius: 10000 } });
  } finally {
    loading.value = false;
  }
}
</script>
