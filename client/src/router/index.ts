import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { getToken } from '@/api';
import { setPageTitle } from '@/utils/seo';

/** 主应用页面：H5 与 PC 共用同一套路由与组件，仅外壳不同。 */
const mainRoutes: RouteRecordRaw[] = [
  { path: '/', name: 'Home', component: () => import('@/views/Home.vue'), meta: { title: '首页' } },
  { path: '/discover', name: 'Discover', component: () => import('@/views/Discover.vue'), meta: { title: '找师傅' } },
  { path: '/publish', name: 'Publish', component: () => import('@/views/Publish.vue'), meta: { title: '发布需求' } },
  { path: '/orders', name: 'Orders', component: () => import('@/views/Orders.vue'), meta: { title: '订单' } },
  { path: '/favorites', name: 'Favorites', component: () => import('@/views/Favorites.vue'), meta: { title: '我的关注' } },
  { path: '/mine', name: 'Mine', component: () => import('@/views/Mine.vue'), meta: { title: '我的' } },
];

/** 师傅独立端：独立壳、独立导航，不与客户 tabbar / 桌面壳混用。 */
const workerRoutes: RouteRecordRaw[] = [
  { path: '/worker', redirect: '/worker/home' },
  {
    path: '/worker/home',
    name: 'WorkerHome',
    component: () => import('@/views/worker/WorkerHome.vue'),
    meta: { title: '师傅工作台', worker: true },
  },
  {
    path: '/worker/orders',
    name: 'WorkerOrders',
    component: () => import('@/views/worker/WorkerOrders.vue'),
    meta: { title: '我的订单', worker: true },
  },
  {
    path: '/worker/services',
    name: 'WorkerServices',
    component: () => import('@/views/worker/WorkerServices.vue'),
    meta: { title: '服务推广', worker: true },
  },
  {
    path: '/worker/withdraw',
    name: 'WorkerWithdraw',
    component: () => import('@/views/worker/WorkerWithdraw.vue'),
    meta: { title: '收入提现', worker: true },
  },
  {
    path: '/worker/profile',
    name: 'WorkerProfile',
    component: () => import('@/views/worker/WorkerProfile.vue'),
    meta: { title: '师傅资料', worker: true },
  },
];

const publicRoutes: RouteRecordRaw[] = [
  { path: '/login', name: 'Login', component: () => import('@/views/Login.vue'), meta: { public: true } },
  {
    path: '/worker-service/:code',
    name: 'WorkerServiceShare',
    component: () => import('@/views/worker/ServiceShare.vue'),
    meta: { public: true, title: '师傅服务' },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes: [...publicRoutes, ...mainRoutes, ...workerRoutes],
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach((to) => {
  if (!to.meta.public && !getToken()) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }
  return true;
});

router.afterEach((to) => {
  setPageTitle(to.meta.title as string | undefined);
});

export default router;
