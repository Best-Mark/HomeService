<template>
  <div class="login-page">
    <div class="login-box">
      <h1>安心到家 · 运营后台</h1>
      <p class="muted">培训准入 / 订单调度 / 财务分账 / 风控管理</p>
      <el-form @submit.prevent="submit">
        <el-form-item>
          <el-input v-model="username" placeholder="管理员账号" size="large" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="password" type="password" placeholder="密码" size="large" show-password @keyup.enter="submit" />
        </el-form-item>
        <el-button type="primary" size="large" style="width: 100%" :loading="busy" @click="submit">登录</el-button>
      </el-form>
      <p class="hint">初始账号见服务端 .env（ADMIN_DEFAULT_USERNAME / PASSWORD）</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useAuthStore } from '@/stores/auth';

const username = ref('admin');
const password = ref('');
const busy = ref(false);
const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

async function submit() {
  if (busy.value) return;
  busy.value = true;
  try {
    await auth.login(username.value, password.value);
    router.push((route.query.redirect as string) || '/');
  } catch (e) {
    ElMessage.error((e as Error).message || '登录失败');
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.login-page {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0f2438, #1a9c7a);
}
.login-box {
  width: 400px;
  background: #fff;
  border-radius: 16px;
  padding: 40px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.2);
}
h1 {
  font-size: 24px;
  margin: 0 0 8px;
}
.muted {
  color: #8a8f99;
  font-size: 14px;
}
.hint {
  color: #b0b4bc;
  font-size: 12px;
  text-align: center;
  margin-top: 20px;
}
</style>
