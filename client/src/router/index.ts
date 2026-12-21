import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { getToken } from '@/api';

/** 主应用页面：H5 与 PC 共用同一套路由与组件，仅外壳不同。 */
const mainRoutes: RouteRecordRaw[] = [
  { path: '/', name: 'Home', component: () => import('@/views/Home.vue'), meta: { title: '首页' } },
  { path: '/discover', name: 'Discover', component: () => import('@/views/Discover.vue'), meta: { title: '找师傅' } },
  { path: '/publish', name: 'Publish', component: () => import('@/views/Publish.vue'), meta: { title: '发布需求' } },
  { path: '/orders', name: 'Orders', component: () => import('@/views/Orders.vue'), meta: { title: '订单' } },
  { path: '/mine', name: 'Mine', component: () => import('@/views/Mine.vue'), meta: { title: '我的' } },
  { path: '/worker', name: 'Worker', component: () => import('@/views/WorkerDesk.vue'), meta: { title: '工作台' } },
];

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'Login', component: () => import('@/views/Login.vue'), meta: { public: true } },
    ...mainRoutes,
  ],
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach((to) => {
  if (!to.meta.public && !getToken()) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }
  return true;
});

router.afterEach((to) => {
  const title = to.meta.title as string | undefined;
  document.title = title ? `${title} · 安心到家` : '安心到家';
});

export default router;
