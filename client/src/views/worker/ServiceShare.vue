<template>
  <div class="page share-page">
    <div v-if="loading" class="empty">服务信息加载中…</div>
    <div v-else-if="!service" class="empty">该推广链接不存在或已失效</div>

    <template v-else>
      <section class="hero rise">
        <div class="eyebrow">SERVICE BY {{ service.worker.name }}</div>
        <h1 class="page-title">{{ service.title }}</h1>
        <p class="page-sub">{{ service.serviceType }} · 预计 {{ service.durationHours }} 小时</p>
        <div class="price">¥{{ service.price }}</div>
      </section>

      <section class="card rise rise-1">
        <div class="section-title">服务说明</div>
        <p class="desc">{{ service.description || '师傅尚未填写详细说明，可直接发布需求沟通。' }}</p>
      </section>

      <section class="card rise rise-2">
        <div class="row between">
          <div class="row">
            <span class="avatar">{{ service.worker.name.slice(0, 1) }}</span>
            <div style="margin-left:12px">
              <strong>{{ service.worker.name }}</strong>
              <div class="muted">评分 {{ service.worker.rating }} · 完成 {{ service.worker.completedOrders }} 单</div>
            </div>
          </div>
          <span class="pill">认证师傅</span>
        </div>
        <div class="skills">
          <span v-for="s in service.worker.skills || []" :key="s" class="tag">{{ s }}</span>
        </div>
      </section>

      <div class="cta-box rise rise-3">
        <button class="btn-primary" @click="order">发布需求，预约 TA ›</button>
        <button class="btn-ghost" @click="copy">复制本页链接</button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import { showToast } from '@/utils/toast';

const route = useRoute();
const router = useRouter();
const service = ref<any>(null);
const loading = ref(true);

async function load() {
  try {
    service.value = await api.publicWorkerService(String(route.params.code || ''));
  } catch {
    service.value = null;
  } finally { loading.value = false; }
}
onMounted(load);

function order() {
  router.push({ path: '/publish', query: { serviceType: service.value?.serviceType, worker: service.value?.worker?.name } });
}

async function copy() {
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(location.href);
    else {
      const el = document.createElement('textarea');
      el.value = location.href;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    showToast('链接已复制', 'success');
  } catch {
    showToast('复制失败，请长按地址栏复制', 'error');
  }
}
</script>

<style scoped>
.share-page { max-width: 560px; margin: 0 auto; }
.hero { background: linear-gradient(135deg, #f2f9f6, #fff); border: 1px solid #d8ece4; border-radius: var(--r-lg); padding: 22px; }
.price { font-size: 30px; font-weight: 700; color: var(--brand-dark); margin-top: 8px; }
.desc { color: var(--text-soft); font-size: 14px; line-height: 1.7; }
.avatar { width: 42px; height: 42px; border-radius: 50%; background: var(--brand-soft); color: var(--brand-dark); display: flex; align-items: center; justify-content: center; font-weight: 700; }
.skills { margin-top: 12px; }
.cta-box { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; }
.btn-ghost { border: 1px solid var(--border-strong); background: #fff; border-radius: var(--r-md); padding: 12px; }
</style>
