import { createRouter, createWebHistory } from 'vue-router';
import { getToken } from '@/api';
import Layout from '@/layout/Layout.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/Login.vue'),
      meta: { public: true },
    },
    {
      path: '/',
      component: Layout,
      children: [
        { path: '', name: 'Overview', component: () => import('@/views/Overview.vue'), meta: { title: '概览' } },
        { path: 'orders', name: 'Orders', component: () => import('@/views/Orders.vue'), meta: { title: '订单管理' } },
        { path: 'workers', name: 'Workers', component: () => import('@/views/Workers.vue'), meta: { title: '师傅管理' } },
        { path: 'certificates', name: 'Certificates', component: () => import('@/views/Certificates.vue'), meta: { title: '结业证书' } },
        { path: 'companies', name: 'Companies', component: () => import('@/views/Companies.vue'), meta: { title: '企业管理' } },
        { path: 'finance', name: 'Finance', component: () => import('@/views/Finance.vue'), meta: { title: '财务结算' } },
        { path: 'site', name: 'SiteSettings', component: () => import('@/views/SiteSettings.vue'), meta: { title: '网站管理' } },
        { path: 'service-types', name: 'ServiceTypes', component: () => import('@/views/ServiceTypes.vue'), meta: { title: '服务分类' } },
        { path: 'settings', name: 'Settings', component: () => import('@/views/Settings.vue'), meta: { title: '系统配置' } },
        { path: 'self-heal', name: 'SelfHeal', component: () => import('@/views/SelfHeal.vue'), meta: { title: '自愈状态' } },
        { path: 'update', name: 'Update', component: () => import('@/views/Update.vue'), meta: { title: '系统更新' } },
      ],
    },
  ],
});

router.beforeEach((to) => {
  if (!to.meta.public && !getToken()) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }
  return true;
});

export default router;
