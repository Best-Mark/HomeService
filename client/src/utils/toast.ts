import { reactive } from 'vue';

/** 轻量全局反馈：替代 alert/confirm，信息层不打断，操作确认走底部弹层。 */
export interface ToastItem {
  id: number;
  text: string;
  kind: 'info' | 'success' | 'error';
}

let seq = 0;
export const toastState = reactive<{ items: ToastItem[] }>({ items: [] });

export function showToast(text: string, kind: ToastItem['kind'] = 'info') {
  const id = ++seq;
  toastState.items.push({ id, text, kind });
  setTimeout(() => {
    const i = toastState.items.findIndex((t) => t.id === id);
    if (i >= 0) toastState.items.splice(i, 1);
  }, 2600);
}

interface ConfirmState {
  visible: boolean;
  title: string;
  message: string;
  confirmText: string;
  resolve: ((v: boolean) => void) | null;
}
export const confirmState = reactive<ConfirmState>({
  visible: false, title: '', message: '', confirmText: '确认', resolve: null,
});

/** 底部弹层确认：Promise 化，成对防重入由调用方守卫 */
export function showConfirm(message: string, title = '请确认', confirmText = '确认'): Promise<boolean> {
  if (confirmState.visible) return Promise.resolve(false);
  confirmState.title = title;
  confirmState.message = message;
  confirmState.confirmText = confirmText;
  confirmState.visible = true;
  return new Promise((resolve) => { confirmState.resolve = resolve; });
}

export function settleConfirm(value: boolean) {
  const resolve = confirmState.resolve;
  confirmState.resolve = null;
  confirmState.visible = false;
  if (resolve) resolve(value);
}
