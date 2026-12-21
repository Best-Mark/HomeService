<template>
  <Teleport to="body">
    <Transition name="sheet">
      <div v-if="modelValue" class="bs-mask" @click="onMask">
        <div class="bs-panel" @click.stop>
          <div class="bs-handle"></div>
          <div v-if="title" class="bs-title">{{ title }}</div>
          <slot />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
defineProps<{ modelValue: boolean; title?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

function onMask() {
  emit('update:modelValue', false);
}
</script>

<style scoped>
.bs-mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 120;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.bs-panel {
  width: 100%;
  max-width: 560px;
  background: #fff;
  border-radius: 24px 24px 0 0;
  padding: 12px 20px 20px;
  padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  max-height: 80vh;
  overflow-y: auto;
}
.bs-handle {
  width: 36px;
  height: 4px;
  border-radius: 2px;
  background: #d8dbe0;
  margin: 2px auto 12px;
}
.bs-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 14px;
  text-align: center;
}
.sheet-enter-active,
.sheet-leave-active {
  transition: opacity 0.2s;
}
.sheet-enter-active .bs-panel,
.sheet-leave-active .bs-panel {
  transition: transform 0.2s;
}
.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;
}
.sheet-enter-from .bs-panel,
.sheet-leave-to .bs-panel {
  transform: translateY(100%);
}
</style>
