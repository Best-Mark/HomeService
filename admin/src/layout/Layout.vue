<template>
  <el-container class="layout">
    <el-aside width="220px" class="aside">
      <div class="logo">安心到家 · 运营</div>
      <el-menu
        :default-active="route.path"
        router
        background-color="#0f2438"
        text-color="#c7d2de"
        active-text-color="#1a9c7a"
      >
        <el-menu-item index="/">
          <el-icon><DataBoard /></el-icon><span>概览</span>
        </el-menu-item>
        <el-menu-item index="/orders">
          <el-icon><List /></el-icon><span>订单管理</span>
        </el-menu-item>
        <el-menu-item index="/workers">
          <el-icon><User /></el-icon><span>师傅管理</span>
        </el-menu-item>
        <el-menu-item index="/certificates">
          <el-icon><Tickets /></el-icon><span>结业证书</span>
        </el-menu-item>
        <el-menu-item index="/companies">
          <el-icon><OfficeBuilding /></el-icon><span>企业管理</span>
        </el-menu-item>
        <el-menu-item index="/finance">
          <el-icon><Wallet /></el-icon><span>财务结算</span>
        </el-menu-item>
        <el-menu-item index="/site">
          <el-icon><Monitor /></el-icon><span>网站管理</span>
        </el-menu-item>
        <el-menu-item index="/service-types">
          <el-icon><Grid /></el-icon><span>服务分类</span>
        </el-menu-item>
        <el-menu-item index="/settings">
          <el-icon><Setting /></el-icon><span>系统配置</span>
        </el-menu-item>
        <el-menu-item index="/self-heal">
          <el-icon><MagicStick /></el-icon><span>自愈状态</span>
        </el-menu-item>
        <el-menu-item index="/update">
          <el-icon><Refresh /></el-icon><span>系统更新</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="header">
        <div>{{ route.meta.title || '运营后台' }}</div>
        <div>
          <span class="muted">{{ auth.username }}</span>
          <el-button link type="primary" @click="logout">退出</el-button>
        </div>
      </el-header>
      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { DataBoard, List, User, Tickets, OfficeBuilding, Wallet, Monitor, Grid, Setting, MagicStick, Refresh } from '@element-plus/icons-vue';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

function logout() {
  auth.logout();
  router.push('/login');
}
</script>

<script lang="ts">
export default { name: 'Layout' };
</script>

<style scoped>
.layout {
  height: 100vh;
}
.aside {
  background: #0f2438;
}
.logo {
  height: 60px;
  line-height: 60px;
  text-align: center;
  color: #fff;
  font-size: 18px;
  font-weight: 600;
}
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-bottom: 1px solid #eef0f3;
}
.main {
  background: #f5f6f8;
}
.muted {
  color: #8a8f99;
  margin-right: 12px;
}
</style>
