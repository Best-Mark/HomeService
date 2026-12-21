import { defineStore } from 'pinia';
import { api, clearToken, getToken, setToken } from '@/api';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: getToken() || '',
    profile: null as any,
    loaded: false,
  }),
  getters: {
    isLogged: (s) => !!s.token,
    roles: (s): string[] => s.profile?.roles ?? [],
    isWorker: (s): boolean => (s.profile?.roles ?? []).some((r: string) => r === 'worker' || r === 'leader'),
  },
  actions: {
    setToken(token: string) {
      this.token = token;
      setToken(token);
      this.loaded = false;
    },
    async loadProfile(force = false) {
      if (!this.token) return null;
      if (this.loaded && !force) return this.profile;
      try {
        this.profile = await api.me();
        this.loaded = true;
      } catch {
        this.profile = null;
      }
      return this.profile;
    },
    logout() {
      this.token = '';
      this.profile = null;
      this.loaded = false;
      clearToken();
    },
  },
});
