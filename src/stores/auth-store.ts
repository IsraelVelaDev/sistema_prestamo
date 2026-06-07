import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Usuario, Role, ApiResponse, LoginResponse } from '@/types';

// ==========================================
// Auth Store Types
// ==========================================

interface AuthState {
  user: Usuario | null;
  token: string | null;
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
  setToken: (token: string | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

interface AuthStore extends AuthState, AuthActions {}

// ==========================================
// Initial State
// ==========================================

const initialState: AuthState = {
  user: null,
  token: null,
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

          // API returns { message, user, token } on success
          if (!response.ok) {
            set({
              isLoading: false,
              error: data.error || 'Error al iniciar sesión',
              isAuthenticated: false,
              user: null,
              token: null,
            });
            return false;
          }

          // Check for user in response (direct from API)
          const user = data.user || (data.data && data.data.user);
          const token = data.token;

          if (!user) {
            set({
              isLoading: false,
              error: 'Error al obtener datos del usuario',
              isAuthenticated: false,
              user: null,
              token: null,
            });
            return false;
          }

          set({
            user: user,
            token: token || null,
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
            token: null,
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
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: null,
          });
        }
      },

      fetchUser: async (): Promise<void> => {
        set({ isLoading: true, error: null });

        try {
          const token = get().token;
          const headers: HeadersInit = {
            'Content-Type': 'application/json',
          };
          
          // Include token in Authorization header if available
          if (token) {
            headers['Authorization'] = `Bearer ${token}`;
          }

          const response = await fetch('/api/auth/me', { headers });
          const data = await response.json();

          // API returns { user } on success
          if (!response.ok) {
            set({
              user: null,
              token: null,
              isAuthenticated: false,
              isLoading: false,
            });
            return;
          }

          const user = data.user || (data.data && data.data);

          if (!user) {
            set({
              user: null,
              token: null,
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
            token: null,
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

      setToken: (token: string | null) => {
        set({ token });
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
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// ==========================================
// Selector Hooks
// ==========================================

export const useUser = () => useAuthStore((state) => state.user);
export const useToken = () => useAuthStore((state) => state.token);
export const useIsAuthenticated = () => useAuthStore((state) => state.isAuthenticated);
export const useAuthLoading = () => useAuthStore((state) => state.isLoading);
export const useAuthError = () => useAuthStore((state) => state.error);

// ==========================================
// API Client Helper
// ==========================================

/**
 * Helper function to make authenticated API requests
 * Automatically includes the token from the auth store
 */
export async function authFetch<T = unknown>(
  url: string, 
  options: RequestInit = {}
): Promise<{ data?: T; error?: string; success: boolean }> {
  try {
    // Get token from localStorage directly (for use outside React components)
    const stored = localStorage.getItem('auth-storage');
    let token: string | null = null;
    
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        token = parsed.state?.token;
      } catch {
        // Ignore parse errors
      }
    }

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Include token in Authorization header if available
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || 'Error en la solicitud',
      };
    }

    return {
      success: true,
      data: data.data || data,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error de conexión',
    };
  }
}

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
