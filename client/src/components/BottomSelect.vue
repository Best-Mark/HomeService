<template>
  <div class="bs-select" @click="open = true">
    <span class="bs-value">{{ currentLabel || placeholder }}</span>
    <span class="bs-arrow">›</span>
    <BottomSheet v-model="open" :title="label">
      <button
        v-for="opt in options"
        :key="String(opt.value)"
        type="button"
        class="bs-option"
        :class="{ active: opt.value === modelValue }"
        @click="choose(opt.value)"
      >
        {{ opt.label }}
        <span v-if="opt.value === modelValue" class="bs-check">✓</span>
      </button>
    </BottomSheet>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import BottomSheet from './BottomSheet.vue';

interface Option {
  value: string | number;
  label: string;
}

const props = defineProps<{
  modelValue: string | number | null;
  options: Option[];
  label?: string;
  placeholder?: string;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: string | number] }>();

const open = ref(false);
const currentLabel = computed(() => props.options.find((o) => o.value === props.modelValue)?.label ?? '');

function choose(value: string | number) {
  emit('update:modelValue', value);
  open.value = false;
}
</script>

<style scoped>
.bs-select {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  background: #f7f8fa;
  border-radius: 10px;
  cursor: pointer;
  font-size: 14px;
}
.bs-value {
  color: #1f2430;
}
.bs-arrow {
  color: #8a8f99;
  font-size: 18px;
}
.bs-option {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  padding: 14px 12px;
  border: 0;
  border-bottom: 1px solid #f0f1f3;
  background: transparent;
  font-size: 15px;
  color: #1f2430;
  text-align: left;
  cursor: pointer;
}
.bs-option.active {
  color: #1a9c7a;
  font-weight: 600;
}
.bs-check {
  color: #1a9c7a;
}
</style>
