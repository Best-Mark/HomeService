import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { useSiteStore } from './stores/site';
import './styles/index.css';
import './styles/desktop.css';

const pinia = createPinia();
const app = createApp(App);
app.use(pinia).use(router);

// 站点配置非阻塞加载：首帧用缓存/默认，返回后即时更新 title/meta/og/favicon
void useSiteStore(pinia).load();

app.mount('#app');
