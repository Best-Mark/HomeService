<template>
  <div class="page">
    <!-- 账户头图：温馨问候 + 身份 -->
    <section class="profile-hero rise">
      <div class="hero-glow"></div>
      <div class="profile-inner" v-if="auth.isLogged">
        <span class="avatar profile-avatar">{{ (auth.profile?.nickname || '用').slice(0, 1) }}</span>
        <div>
          <div class="profile-name">{{ auth.profile?.nickname || '亲爱的用户' }}</div>
          <div class="profile-phone">{{ auth.profile?.phone || '未绑定手机号' }}</div>
          <span class="profile-badge">✦ 安心会员</span>
        </div>
      </div>
      <div class="profile-inner" v-else>
        <span class="avatar profile-avatar">客</span>
        <div>
          <div class="profile-name">你好，访客</div>
          <div class="profile-phone">登录后享受专属服务</div>
          <button class="hero-login" @click="router.push('/login')">立即登录 ›</button>
        </div>
      </div>
    </section>

    <div class="section-head">
      <div><div class="section-title">常用服务</div><div class="section-desc">更多能力正在路上</div></div>
    </div>
    <div class="card menu-card rise rise-2">
      <button class="menu-item" @click="toast('企业/机构入驻即将开放')"><span class="menu-icon">🏢</span><span>企业/机构入驻</span><span class="soon">即将开放</span><span class="chev">›</span></button>
      <button class="menu-item" @click="router.push('/orders')"><span class="menu-icon">⭐</span><span>我的评价</span><span class="soon">在订单中查看</span><span class="chev">›</span></button>
      <button v-if="auth.isLogged" class="menu-item" @click="router.push('/favorites')"><span class="menu-icon">☆</span><span>我的关注</span><span class="chev">›</span></button>
      <button class="menu-item" @click="toast('联系客服：400-XXX-XXXX')"><span class="menu-icon">💬</span><span>联系客服</span><span class="chev">›</span></button>
      <template v-if="auth.isWorker">
        <button class="menu-item" @click="moreOpen = !moreOpen"><span class="menu-icon">⋯</span><span>更多</span><span class="chev" :class="{ open: moreOpen }">›</span></button>
        <button v-if="moreOpen" class="menu-item nested" @click="router.push('/worker/home')"><span class="menu-icon">🛠</span><span>师傅工作台</span><span class="chev">›</span></button>
      </template>
      <button v-if="auth.isLogged" class="menu-item logout" @click="logout"><span class="menu-icon">↪</span><span>退出登录</span><span class="chev">›</span></button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { showToast } from '@/utils/toast';

const router = useRouter();
const auth = useAuthStore();
const moreOpen = ref(false);

onMounted(async () => {
  if (!auth.isLogged) return;
  await auth.loadProfile();
});

function toast(msg: string) { showToast(msg); }

function logout() {
  auth.logout();
  showToast('已安全退出', 'success');
  router.push('/login');
}
</script>

<style scoped>
.profile-hero { position: relative; overflow: hidden; border-radius: var(--r-lg); background: linear-gradient(125deg, #1b9277, #0f6552); margin-bottom: 16px; box-shadow: 0 12px 30px rgba(20, 116, 93, 0.2); }
.hero-glow { position: absolute; width: 200px; height: 200px; border-radius: 50%; right: -50px; top: -90px; background: rgba(255,255,255,0.08); animation: breathe 5s ease-in-out infinite; }
.profile-inner { position: relative; display: flex; align-items: center; padding: 26px 20px; color: #fff; }
.profile-avatar { width: 58px; height: 58px; background: rgba(255,255,255,0.18); border: 2px solid rgba(255,255,255,0.5); font-size: 24px; box-shadow: none; }
.profile-name { font-size: 20px; font-weight: 700; margin-left: 14px; }
.profile-phone { font-size: 12px; opacity: 0.8; margin-left: 14px; margin-top: 2px; }
.profile-badge { display: inline-block; margin-left: 14px; margin-top: 6px; font-size: 11px; background: rgba(255,255,255,0.18); border-radius: var(--r-pill); padding: 2px 10px; }
.hero-login { margin-left: 14px; margin-top: 8px; border: 0; background: #fff; color: var(--brand-dark); border-radius: var(--r-pill); padding: 5px 14px; font-size: 12px; font-weight: 700; }
.menu-card { padding: 6px 16px; }
.menu-item { display: flex; align-items: center; width: 100%; padding: 14px 0; border: 0; border-bottom: 1px solid var(--border); background: transparent; font-size: 15px; text-align: left; transition: padding-left var(--dur) var(--ease); }
.menu-item:last-child { border-bottom: 0; }
.menu-item:hover { padding-left: 4px; }
.menu-icon { width: 28px; font-size: 17px; }
.menu-item.nested { padding-left: 12px; color: var(--muted); font-size: 14px; }
.menu-item.nested:hover { padding-left: 16px; }
.soon { margin-left: auto; font-size: 11px; color: var(--muted); background: #f5f3ef; border-radius: var(--r-pill); padding: 2px 8px; }
.chev { margin-left: auto; color: var(--border-strong); font-size: 20px; transition: transform var(--dur) var(--ease); }
.chev.open { transform: rotate(90deg); }
.soon + .chev { margin-left: 8px; }
.logout { color: var(--danger); }
</style>
