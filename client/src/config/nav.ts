/**
 * 菜单唯一真相源：H5 底部 tabBar 与 PC 侧栏共用这一份配置。
 * 新增页面只改这里，两端自动同步。
 */
export interface NavItem {
  path: string;
  label: string;
  icon: string;
  pcOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { path: '/', label: '首页', icon: 'home' },
  { path: '/discover', label: '找师傅', icon: 'discover' },
  { path: '/publish', label: '发布需求', icon: 'publish' },
  { path: '/orders', label: '订单', icon: 'orders' },
  { path: '/mine', label: '我的', icon: 'mine' },
];

/** 需要套壳的页面（主应用）；登录/公开页不套壳。 */
export const SHELL_ROUTES = new Set(['/', '/discover', '/publish', '/orders', '/mine', '/worker']);
