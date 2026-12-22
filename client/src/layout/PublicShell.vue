<template>
  <div class="public-shell">
    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </div>
</template>

<script setup lang="ts">
/** 登录等公开页：不套 tabbar / 桌面侧栏，独立呈现，避免登录页被底部导航割裂。 */
</script>
