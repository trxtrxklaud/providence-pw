import { create } from 'zustand';
import {
  clearUserOfflineData,
  getCurrentAuthScope,
  getLastSyncAt,
} from '@/lib/offlineStorage';
import { clearMemoryCache } from '@/lib/requestCache';
import { notifyLastSyncUpdated } from '@/lib/networkState';
import { useAppStore } from './useAppStore';
import type { User, UserProfile, UserRole } from '@/types/auth';

const migrateLegacyAuthKeys = () => {
  try {
    const legacyToken = localStorage.getItem('auth_token');
    const newToken = localStorage.getItem('providence_auth_token');
    if (!newToken && legacyToken) localStorage.setItem('providence_auth_token', legacyToken);

    const legacyUser = localStorage.getItem('auth_user');
    const newUser = localStorage.getItem('providence_auth_user');
    if (!newUser && legacyUser) localStorage.setItem('providence_auth_user', legacyUser);

    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
  } catch {
    // ignore storage failures
  }
};
migrateLegacyAuthKeys();


interface AuthState {
  token: string | null;
  user: User | null;
  profile: UserProfile | null;
  activeRole: UserRole | string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Actions
  login: (token: string, user: User, profile?: UserProfile, roleOverride?: string) => void;
  setActiveRole: (role: string) => void;
  updateUser: (user: Partial<User>) => void;
  hasPermission: (permissionName: string) => boolean;
  isViewOnly: () => boolean;
  isPrimaryAdmin: () => boolean;
  logout: () => void;
}

const getStoredUser = (): User | null => {
  try {
    const raw = localStorage.getItem('providence_auth_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const getStoredProfile = (): UserProfile | null => {
  try {
    const raw = localStorage.getItem('providence_auth_profile');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const useAuthStore = create<AuthState>((set, get) => ({
  token: localStorage.getItem('providence_auth_token'),
  user: getStoredUser(),
  profile: getStoredProfile(),
  activeRole: localStorage.getItem('providence_active_role'),
  isAuthenticated: !!localStorage.getItem('providence_auth_token'),
  isLoading: false,

  login: (token, user, profile, roleOverride) => {
    const rawRole = typeof user.role === 'string' ? user.role : user.role?.name;
    const determinedRole = roleOverride || profile?.role || rawRole || 'parent';
    
    localStorage.setItem('providence_auth_token', token);
    localStorage.setItem('providence_auth_user', JSON.stringify(user));
    if (profile) {
      localStorage.setItem('providence_auth_profile', JSON.stringify(profile));
    }
    localStorage.setItem('providence_active_role', determinedRole);
    clearMemoryCache();
    notifyLastSyncUpdated(getLastSyncAt(getCurrentAuthScope()), false);

    set({
      token,
      user,
      profile: profile || null,
      activeRole: determinedRole,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  setActiveRole: (role) => {
    localStorage.setItem('providence_active_role', role);
    clearMemoryCache();
    notifyLastSyncUpdated(getLastSyncAt(getCurrentAuthScope()), false);
    set({ activeRole: role });
  },

  updateUser: (updated) => {
    const current = get().user;
    if (!current) return;
    const merged = { ...current, ...updated };
    localStorage.setItem('providence_auth_user', JSON.stringify(merged));
    set({ user: merged });
  },

  hasPermission: (permissionName: string) => {
    const { user, activeRole } = get();
    if (!user) return false;
    // Sub-admins (is_primary_admin === false) strictly check their assigned effective_permissions
    if (user.is_primary_admin === false) {
      const permissions = user.effective_permissions || [];
      return permissions.includes(permissionName);
    }
    if (user.is_primary_admin === true) return true;
    if (activeRole === 'admin' || user.role?.name === 'admin') {
      const username = String(user.username || '').toLowerCase();
      const email = String(user.email || '').toLowerCase();
      if (username === 'admin' && email === 'admin@laprovidence.ma') return true;
    }
    const permissions = user.effective_permissions || [];
    return permissions.includes(permissionName);
  },

  isViewOnly: () => {
    const { user } = get();
    if (!user || user.is_primary_admin !== false) return false;
    const permissions = user.effective_permissions || [];
    return user.role_key === 'view_only' || permissions.includes('view_only');
  },

  isPrimaryAdmin: () => {
    const { user } = get();
    if (!user) return false;
    if (user.is_primary_admin === false) return false;
    if (user.is_primary_admin === true) return true;
    const roleName = typeof user.role === 'string' ? user.role : user.role?.name;
    const username = String(user.username || '').toLowerCase();
    const email = String(user.email || '').toLowerCase();
    return roleName === 'admin' && username === 'admin' && email === 'admin@laprovidence.ma';
  },

  logout: async () => {
    clearMemoryCache();
    // نحذف السجلات المتزامنة فقط لهذا المستخدم، ونُبقي أي سجل غير متزامن محفوظاً دون حذف
    const { cleanupSyncedOperationsOnlyForCurrentUser } = await import('@/lib/offlineSyncQueue');
    await cleanupSyncedOperationsOnlyForCurrentUser();
    await clearUserOfflineData({ clearDrafts: true, allUsers: true });
    useAppStore.getState().resetSessionData();
    localStorage.removeItem('providence_auth_token');
    localStorage.removeItem('providence_auth_user');
    localStorage.removeItem('providence_auth_profile');
    localStorage.removeItem('providence_active_role');
    set({
      token: null,
      user: null,
      profile: null,
      activeRole: null,
      isAuthenticated: false,
    });
  },
}));
