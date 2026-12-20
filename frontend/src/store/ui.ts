import { create } from 'zustand';

export interface Toast { id: number; kind: 'success' | 'error' | 'info'; message: string }
interface UiState {
  sidebarCollapsed: boolean; mobileNav: boolean; toasts: Toast[]; unread: number;
  toggleSidebar: () => void; setMobileNav: (v: boolean) => void; setUnread: (n: number) => void;
  toast: (kind: Toast['kind'], message: string) => void; dismiss: (id: number) => void;
}
let seq = 1;
export const useUi = create<UiState>((set, get) => ({
  sidebarCollapsed: localStorage.getItem('aca.sidebar') === '1', mobileNav: false, toasts: [], unread: 0,
  toggleSidebar: () => { const v = !get().sidebarCollapsed; localStorage.setItem('aca.sidebar', v ? '1' : '0'); set({ sidebarCollapsed: v }); },
  setMobileNav: (v) => set({ mobileNav: v }), setUnread: (n) => set({ unread: n }),
  toast: (kind, message) => { const id = seq++; set({ toasts: [...get().toasts, { id, kind, message }] }); setTimeout(() => get().dismiss(id), 4500); },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));
export const toast = {
  success: (m: string) => useUi.getState().toast('success', m),
  error: (m: string) => useUi.getState().toast('error', m),
  info: (m: string) => useUi.getState().toast('info', m),
};
