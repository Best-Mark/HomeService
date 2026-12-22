<template>
  <div class="login-page">
    <div class="login-bg-circle login-bg-circle-a"></div>
    <div class="login-bg-circle login-bg-circle-b"></div>

    <div class="login-card rise">
      <div class="login-brand">
        <span class="brand-mark">
          <img v-if="site.info.logo" :src="site.info.logo" alt="" class="login-logo-img" />
          <span v-else>✦</span>
        </span>
        <div>
          <div class="login-logo">{{ site.info.title }}</div>
          <div class="login-tagline">持证上门 · 就近匹配 · 平台托管</div>
        </div>
      </div>

      <div class="login-divider"><span>欢迎回来</span></div>

      <button v-if="!showPhone" class="btn-primary" :disabled="wxBusy" @click="wxLogin">
        {{ wxBusy ? '正在唤起微信…' : '微信快捷登录' }}
      </button>

      <template v-else>
        <div class="field-label">手机号</div>
        <div class="login-field">
          <span class="field-icon">📱</span>
          <input v-model="phone" class="input" placeholder="请输入手机号" maxlength="11" inputmode="numeric" />
        </div>
        <div class="field-label" style="margin-top:14px">验证码</div>
        <div class="login-field">
          <span class="field-icon">✉</span>
          <input v-model="code" class="input" placeholder="请输入验证码" maxlength="6" inputmode="numeric" />
        </div>
        <p v-if="error" class="login-error">{{ error }}</p>
        <div v-else class="login-hint">开发体验环境验证码为 123456</div>
        <button class="btn-primary" style="margin-top:16px" :disabled="busy" @click="phoneLogin">
          {{ busy ? '登录中…' : '登录 / 注册 ›' }}
        </button>
      </template>

      <button class="switch-login" @click="showPhone = !showPhone; error = ''">
        {{ showPhone ? '返回微信登录' : '使用手机号登录' }}
      </button>

      <div class="login-trust">
        <span>✓ 实名认证</span><span>✓ 平台托管</span><span>✓ 售后无忧</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api, setToken } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { useSiteStore } from '@/stores/site';
import { showToast } from '@/utils/toast';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const site = useSiteStore();

const showPhone = ref(false);
const wxBusy = ref(false);
const busy = ref(false);
const phone = ref('');
const code = ref('');
const error = ref('');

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
  const timer = setTimeout(() => { wxBusy.value = false; }, 12000);
  const isWechat = /MicroMessenger/i.test(navigator.userAgent);
  if (!isWechat) {
    clearTimeout(timer);
    wxBusy.value = false;
    showPhone.value = true;
    showToast('非微信环境请使用手机号登录');
    return;
  }
  showToast('微信网页授权尚未接入，请先用手机号登录');
  clearTimeout(timer);
  wxBusy.value = false;
  showPhone.value = true;
}

async function phoneLogin() {
  if (busy.value) return;
  error.value = '';
  if (!/^1\d{10}$/.test(phone.value)) {
    error.value = '请输入正确的手机号';
    return;
  }
  busy.value = true;
  try {
    const data = await api.phoneLogin(phone.value, code.value);
    await finish(data);
    showToast('登录成功，欢迎回来', 'success');
  } catch (e) {
    error.value = (e as Error).message || '登录失败，请稍后重试';
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.login-page {
  position: relative;
  min-height: 100vh;
  display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, #f6f3ee 0%, #e7f3ed 52%, #dceee6 100%);
  padding: 24px 18px;
  overflow: hidden;
}
.login-bg-circle { position: absolute; border-radius: 50%; background: rgba(23, 132, 107, 0.07); }
.login-bg-circle-a { width: 320px; height: 320px; left: -120px; top: -120px; animation: float 7s ease-in-out infinite; }
.login-bg-circle-b { width: 240px; height: 240px; right: -80px; bottom: -100px; background: rgba(224, 143, 90, 0.09); animation: breathe 6s ease-in-out infinite; }
.login-card {
  position: relative; width: 100%; max-width: 400px;
  background: #fff; border: 1px solid var(--border);
  border-radius: 24px; padding: 34px 26px 26px;
  box-shadow: 0 20px 50px rgba(34, 51, 46, 0.1);
}
.login-brand { display: flex; align-items: center; justify-content: center; }
.brand-mark {
  width: 52px; height: 52px; border-radius: 16px; margin-right: 12px;
  background: linear-gradient(135deg, #1c9a7a, #12745e); color: #fff;
  display: flex; align-items: center; justify-content: center; font-size: 24px;
  box-shadow: var(--shadow-brand);
}
.login-logo-img { width: 34px; height: 34px; object-fit: contain; }
.login-logo { font-size: 24px; font-weight: 700; color: var(--brand-dark); }
.login-tagline { font-size: 12px; color: var(--muted); margin-top: 2px; }
.login-divider { display: flex; align-items: center; text-align: center; margin: 26px 0 20px; color: var(--muted); font-size: 13px; }
.login-divider::before, .login-divider::after { content: ''; flex: 1; height: 1px; background: var(--border); }
.login-divider span { padding: 0 14px; }
.login-field { position: relative; }
.field-icon { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); font-size: 15px; z-index: 1; }
.login-field .input { padding-left: 42px; }
.login-hint { font-size: 12px; color: var(--muted); text-align: center; margin-top: 10px; }
.login-error { font-size: 12px; color: var(--danger); text-align: center; margin-top: 10px; }
.switch-login { display: block; width: 100%; margin-top: 18px; border: 0; background: transparent; color: var(--brand); cursor: pointer; font-size: 14px; }
.login-trust { display: flex; justify-content: center; margin-top: 26px; padding-top: 18px; border-top: 1px solid var(--border); }
.login-trust span { font-size: 11px; color: var(--muted); margin: 0 8px; }
</style>
