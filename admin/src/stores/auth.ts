import { defineStore } from 'pinia';
import { api, clearToken, getToken, setToken } from '@/api';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: getToken() || '',
    username: '',
    roles: [] as string[],
  }),
  getters: {
    isLogged: (s) => !!s.token,
  },
  actions: {
    async login(username: string, password: string) {
      const data = await api.login(username, password);
      this.token = data.accessToken;
      this.username = data.user.nickname;
      this.roles = data.user.roles;
      setToken(this.token);
    },
    logout() {
      this.token = '';
      this.username = '';
      this.roles = [];
      clearToken();
    },
  },
});
