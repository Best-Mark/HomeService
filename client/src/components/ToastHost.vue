<template>
  <Teleport to="body">
    <div class="toast-host" aria-live="polite">
      <TransitionGroup name="toast">
        <div v-for="t in toastState.items" :key="t.id" class="toast" :class="t.kind">
          <span class="toast-icon">{{ t.kind === 'success' ? '✓' : t.kind === 'error' ? '!' : '✦' }}</span>
          <span>{{ t.text }}</span>
        </div>
      </TransitionGroup>
    </div>

    <Transition name="sheet">
      <div v-if="confirmState.visible" class="confirm-mask" @click="settleConfirm(false)">
        <div class="confirm-panel" @click.stop>
          <div class="confirm-handle"></div>
          <div class="confirm-title">{{ confirmState.title }}</div>
          <div class="confirm-message">{{ confirmState.message }}</div>
          <div class="confirm-actions">
            <button class="btn-ghost" @click="settleConfirm(false)">再想想</button>
            <button class="btn-primary" @click="settleConfirm(true)">{{ confirmState.confirmText }}</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { showToast, toastState, confirmState, settleConfirm } from '@/utils/toast';
void showToast;
</script>

<style scoped>
.toast-host {
  position: fixed;
  left: 0; right: 0;
  top: calc(16px + constant(safe-area-inset-top, 0px));
  top: calc(16px + env(safe-area-inset-top, 0px));
  z-index: 300;
  display: flex; flex-direction: column; align-items: center;
  pointer-events: none;
  padding: 0 16px;
}
.toast {
  display: flex; align-items: center;
  max-width: 420px;
  padding: 10px 18px;
  margin-bottom: 8px;
  border-radius: var(--r-pill);
  background: rgba(34, 51, 46, 0.92);
  color: #fff;
  font-size: 14px;
  box-shadow: var(--shadow-2);
}
.toast.success { background: rgba(15, 107, 86, 0.95); }
.toast.error { background: rgba(180, 62, 58, 0.95); }
.toast-icon { margin-right: 8px; font-weight: 700; }
.toast-enter-active, .toast-leave-active { transition: opacity 0.22s var(--ease), transform 0.22s var(--ease); }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(-10px); }

.confirm-mask {
  position: fixed; top: 0; right: 0; bottom: 0; left: 0;
  background: rgba(24, 38, 34, 0.42);
  display: flex; align-items: flex-end; justify-content: center;
  z-index: 301;
}
.confirm-panel {
  width: 100%; max-width: 560px;
  background: #fff;
  border-radius: 24px 24px 0 0;
  padding: 10px 22px calc(24px + constant(safe-area-inset-bottom, 0px));
  padding: 10px 22px calc(24px + env(safe-area-inset-bottom, 0px));
  animation: rise 0.24s var(--ease);
}
.confirm-handle { width: 38px; height: 4px; border-radius: 4px; background: var(--border-strong); margin: 0 auto 16px; }
.confirm-title { font-size: 18px; font-weight: 700; text-align: center; }
.confirm-message { font-size: 14px; color: var(--text-soft); text-align: center; margin: 10px 0 22px; }
.confirm-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.sheet-enter-active, .sheet-leave-active { transition: opacity 0.2s var(--ease); }
.sheet-enter-from, .sheet-leave-to { opacity: 0; }
</style>
