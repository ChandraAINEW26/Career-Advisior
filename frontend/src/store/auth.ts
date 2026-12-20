import { create } from 'zustand';
import { api, setUnauthorizedHandler, tokenStore } from '@/services/api';

export interface AuthUser { id: string; email: string; name: string; role: string; avatarColor: string; mentorStatus: string }
interface AuthState {
  user: AuthUser | null; status: 'idle' | 'loading' | 'ready';
  hydrate: () => Promise<void>;
  login: (email: string, password: string, remember: boolean) => Promise<void>;
  register: (input: Record<string, string>) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}
export const useAuth = create<AuthState>((set, get) => ({
  user: null, status: 'idle',
  async hydrate() {
    if (get().status !== 'idle') return;
    if (!tokenStore.get()) return set({ status: 'ready' });
    set({ status: 'loading' });
    try { set({ user: await api.get('/auth/me'), status: 'ready' }); } catch { tokenStore.clear(); set({ user: null, status: 'ready' }); }
  },
  async login(email, password, remember) {
    const r = await api.post('/auth/login', { email, password, remember });
    tokenStore.set(r.token, remember);
    set({ user: r.user, status: 'ready' });
  },
  async register(input) {
    const r = await api.post('/auth/register', input);
    tokenStore.set(r.token, false);
    set({ user: r.user, status: 'ready' });
  },
  async logout() {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    tokenStore.clear();
    set({ user: null });
  },
  async refresh() { try { set({ user: await api.get('/auth/me') }); } catch { /* ignore */ } },
}));
setUnauthorizedHandler(() => { tokenStore.clear(); useAuth.setState({ user: null }); });
