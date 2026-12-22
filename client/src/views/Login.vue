<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-logo">
        <img v-if="site.info.logo" :src="site.info.logo" alt="" class="login-logo-img" />
        {{ site.info.title }}
      </div>
      <p class="muted">持证上门 · 就近匹配 · 平台托管</p>

      <button v-if="!showPhone" class="btn-primary" :disabled="wxBusy" @click="wxLogin">
        {{ wxBusy ? '正在登录…' : '微信快捷登录' }}
      </button>

      <template v-else>
        <div class="field-label">手机号</div>
        <input v-model="phone" class="input" placeholder="请输入手机号" maxlength="11" />
        <div class="field-label" style="margin-top:12px">验证码</div>
        <input v-model="code" class="input" placeholder="开发环境输入 123456" maxlength="6" />
        <button class="btn-primary" style="margin-top:16px" :disabled="busy" @click="phoneLogin">
          {{ busy ? '登录中…' : '登录 / 注册' }}
        </button>
        <p class="hint">开发期验证码固定为 123456，生产接入短信服务</p>
      </template>

      <button class="switch-login" @click="showPhone = !showPhone">
        {{ showPhone ? '返回微信登录' : '使用手机号登录' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api, setToken } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { useSiteStore } from '@/stores/site';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const site = useSiteStore();

const showPhone = ref(false);
const wxBusy = ref(false);
const busy = ref(false);
const phone = ref('');
const code = ref('');

async function finish(data: any) {
  setToken(data.accessToken);
  auth.setToken(data.accessToken);
  await auth.loadProfile(true);
  router.replace((route.query.redirect as string) || '/');
}

/** 微信登录：code 一次性，失败必须重新取 code；busy + 超时兜底，绝不永久锁死。 */
function wxLogin() {
  if (wxBusy.value) return;
  wxBusy.value = true;
  const timer = setTimeout(() => {
    wxBusy.value = false;
  }, 12000);
  // WEB/H5 内微信登录需 JS-SDK 或开放平台能力；未配置时引导用手机号，不空转
  const isWechat = /MicroMessenger/i.test(navigator.userAgent);
  if (!isWechat) {
    clearTimeout(timer);
    wxBusy.value = false;
    showPhone.value = true;
    alert('非微信环境请使用手机号登录');
    return;
  }
  alert('微信网页授权尚未接入，请先用手机号登录');
  clearTimeout(timer);
  wxBusy.value = false;
  showPhone.value = true;
}

async function phoneLogin() {
  if (busy.value) return;
  if (!/^1\d{10}$/.test(phone.value)) {
    alert('请输入正确的手机号');
    return;
  }
  busy.value = true;
  try {
    const data = await api.phoneLogin(phone.value, code.value);
    await finish(data);
  } catch (e) {
    alert((e as Error).message || '登录失败');
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.login-logo-img {
  width: 36px;
  height: 36px;
  object-fit: contain;
  margin-right: 8px;
  vertical-align: middle;
}
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0f2438, #1a9c7a);
  padding: 20px;
}
.login-card {
  width: 100%;
  max-width: 380px;
  background: #fff;
  border-radius: 16px;
  padding: 32px 24px;
}
.login-logo {
  font-size: 26px;
  font-weight: 700;
  color: var(--brand);
  text-align: center;
}
.login-card > .muted {
  text-align: center;
  margin: 8px 0 28px;
}
.hint {
  color: var(--muted);
  font-size: 12px;
  text-align: center;
  margin-top: 12px;
}
.switch-login {
  display: block;
  width: 100%;
  margin-top: 20px;
  border: 0;
  background: transparent;
  color: var(--brand);
  cursor: pointer;
  font-size: 14px;
}
</style>
