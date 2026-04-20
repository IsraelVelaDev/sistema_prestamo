import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Usuario, Role, ApiResponse, LoginResponse } from '@/types';

// ==========================================
// Auth Store Types
// ==========================================

interface AuthState {
  user: Usuario | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

interface AuthActions {
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  fetchUser: () => Promise<void>;
  clearAuth: () => void;
  setUser: (user: Usuario | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

interface AuthStore extends AuthState, AuthActions {}

// ==========================================
// Initial State
// ==========================================

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

// ==========================================
// Auth Store
// ==========================================

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      login: async (email: string, password: string): Promise<boolean> => {
        set({ isLoading: true, error: null });

        try {
          const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
          });

          const data = await response.json();

          // API returns { message, user } on success
          if (!response.ok) {
            set({
              isLoading: false,
              error: data.error || 'Error al iniciar sesión',
              isAuthenticated: false,
              user: null,
            });
            return false;
          }

          // Check for user in response (direct from API)
          const user = data.user || (data.data && data.data.user);

          if (!user) {
            set({
              isLoading: false,
              error: 'Error al obtener datos del usuario',
              isAuthenticated: false,
              user: null,
            });
            return false;
          }

          set({
            user: user,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });

          return true;
        } catch (error) {
          set({
            isLoading: false,
            error: error instanceof Error ? error.message : 'Error de conexión',
            isAuthenticated: false,
            user: null,
          });
          return false;
        }
      },

      logout: async (): Promise<void> => {
        set({ isLoading: true });

        try {
          await fetch('/api/auth/logout', {
            method: 'POST',
          });
        } catch (error) {
          console.error('Error during logout:', error);
        } finally {
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            error: null,
          });
        }
      },

      fetchUser: async (): Promise<void> => {
        set({ isLoading: true, error: null });

        try {
          const response = await fetch('/api/auth/me');
          const data = await response.json();

          // API returns { user } on success
          if (!response.ok) {
            set({
              user: null,
              isAuthenticated: false,
              isLoading: false,
            });
            return;
          }

          const user = data.user || (data.data && data.data);

          if (!user) {
            set({
              user: null,
              isAuthenticated: false,
              isLoading: false,
            });
            return;
          }

          set({
            user: user,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            error: error instanceof Error ? error.message : 'Error al obtener usuario',
          });
        }
      },

      clearAuth: () => {
        set(initialState);
      },

      setUser: (user: Usuario | null) => {
        set({
          user,
          isAuthenticated: !!user,
        });
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      setError: (error: string | null) => {
        set({ error });
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// ==========================================
// Selector Hooks
// ==========================================

export const useUser = () => useAuthStore((state) => state.user);
export const useIsAuthenticated = () => useAuthStore((state) => state.isAuthenticated);
export const useAuthLoading = () => useAuthStore((state) => state.isLoading);
export const useAuthError = () => useAuthStore((state) => state.error);

// ==========================================
// Role Helpers
// ==========================================

export const hasRole = (user: Usuario | null, roles: Role | Role[]): boolean => {
  if (!user) return false;
  const roleArray = Array.isArray(roles) ? roles : [roles];
  return roleArray.includes(user.role as Role);
};

export const isAdmin = (user: Usuario | null): boolean => {
  return hasRole(user, Role.ADMIN);
};

export const isDirector = (user: Usuario | null): boolean => {
  return hasRole(user, Role.DIRECTOR);
};

export const isUser = (user: Usuario | null): boolean => {
  return hasRole(user, Role.USER);
};

export const canManageEquipos = (user: Usuario | null): boolean => {
  return hasRole(user, [Role.ADMIN]);
};

export const canApproveSolicitudes = (user: Usuario | null): boolean => {
  return hasRole(user, [Role.ADMIN]);
};

export const canViewReports = (user: Usuario | null): boolean => {
  return hasRole(user, [Role.ADMIN, Role.DIRECTOR]);
};
