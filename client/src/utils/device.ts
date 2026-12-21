import { ref } from 'vue';

/**
 * 设备判断唯一真相源：
 * - PC = 宽屏 + 精确指针（min-width:1024px and pointer:fine）
 * - 其余走 H5 移动端自适应
 * 同一套路由/页面组件，PC 只换壳和样式，不拆多入口/多 HTML。
 */
const PC_QUERY = '(min-width: 1024px) and (pointer: fine)';

const mql = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia(PC_QUERY)
  : null;

export const isPC = ref<boolean>(mql?.matches ?? false);

if (mql) {
  const onChange = (e: MediaQueryListEvent | MediaQueryList) => {
    isPC.value = e.matches;
  };
  if (mql.addEventListener) mql.addEventListener('change', onChange as (e: MediaQueryListEvent) => void);
  else if (mql.addListener) mql.addListener(onChange as (e: MediaQueryListEvent) => void);
}
