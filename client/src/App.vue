<template>
  <component :is="shellComponent" />
  <ToastHost />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { isPC } from '@/utils/device';
import MobileShell from '@/layout/MobileShell.vue';
import DesktopShell from '@/layout/DesktopShell.vue';
import PublicShell from '@/layout/PublicShell.vue';
import ToastHost from '@/components/ToastHost.vue';

const route = useRoute();

/** 登录等公开页不套 tabbar；主应用按设备切换 H5/PC 壳，页面组件完全共用。 */
const shellComponent = computed(() => {
  if (route.meta.public) return PublicShell;
  return isPC.value ? DesktopShell : MobileShell;
});
</script>
