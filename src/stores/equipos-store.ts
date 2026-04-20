import { create } from 'zustand';
import type { Equipo, EquipoFilters, ApiResponse, PaginatedResponse, EquipoStatus } from '@/types';

// ==========================================
// Equipos Store Types
// ==========================================

interface EquiposState {
  equipos: Equipo[];
  selectedEquipo: Equipo | null;
  filters: EquipoFilters;
  isLoading: boolean;
  error: string | null;
  total: number;
  page: number;
  pageSize: number;
}

interface EquiposActions {
  fetchEquipos: () => Promise<void>;
  fetchEquipoById: (id: string) => Promise<Equipo | null>;
  selectEquipo: (equipo: Equipo | null) => void;
  setFilters: (filters: Partial<EquipoFilters>) => void;
  clearFilters: () => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  createEquipo: (equipo: Omit<Equipo, 'id' | 'createdAt' | 'updatedAt'>) => Promise<boolean>;
  updateEquipo: (id: string, data: Partial<Equipo>) => Promise<boolean>;
  deleteEquipo: (id: string) => Promise<boolean>;
  refreshEquipos: () => Promise<void>;
}

interface EquiposStore extends EquiposState, EquiposActions {}

// ==========================================
// Initial State
// ==========================================

const initialState: EquiposState = {
  equipos: [],
  selectedEquipo: null,
  filters: {
    categoria: undefined,
    estado: undefined,
    search: undefined,
  },
  isLoading: false,
  error: null,
  total: 0,
  page: 1,
  pageSize: 10,
};

// ==========================================
// Equipos Store
// ==========================================

export const useEquiposStore = create<EquiposStore>((set, get) => ({
  ...initialState,

  fetchEquipos: async (): Promise<void> => {
    set({ isLoading: true, error: null });

    const { filters, page, pageSize } = get();

    try {
      const params = new URLSearchParams();
      
      if (filters.categoria) {
        params.append('categoria', filters.categoria);
      }
      if (filters.estado) {
        params.append('estado', filters.estado);
      }
      if (filters.search) {
        params.append('search', filters.search);
      }
      params.append('page', page.toString());
      params.append('pageSize', pageSize.toString());

      const response = await fetch(`/api/equipos?${params.toString()}`);
      const data: ApiResponse<PaginatedResponse<Equipo>> = await response.json();

      if (!response.ok || !data.success || !data.data) {
        set({
          isLoading: false,
          error: data.error || 'Error al obtener equipos',
        });
        return;
      }

      set({
        equipos: data.data.data,
        total: data.data.total,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Error de conexión',
      });
    }
  },

  fetchEquipoById: async (id: string): Promise<Equipo | null> => {
    set({ isLoading: true, error: null });

    try {
      const response = await fetch(`/api/equipos/${id}`);
      const data: ApiResponse<Equipo> = await response.json();

      if (!response.ok || !data.success || !data.data) {
        set({
          isLoading: false,
          error: data.error || 'Error al obtener equipo',
        });
        return null;
      }

      set({
        selectedEquipo: data.data,
        isLoading: false,
      });

      return data.data;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Error de conexión',
      });
      return null;
    }
  },

  selectEquipo: (equipo: Equipo | null) => {
    set({ selectedEquipo: equipo });
  },

  setFilters: (newFilters: Partial<EquipoFilters>) => {
    const { filters } = get();
    set({
      filters: { ...filters, ...newFilters },
      page: 1, // Reset to first page when filters change
    });
  },

  clearFilters: () => {
    set({
      filters: initialState.filters,
      page: 1,
    });
  },

  setPage: (page: number) => {
    set({ page });
  },

  setPageSize: (pageSize: number) => {
    set({ pageSize, page: 1 });
  },

  createEquipo: async (equipo: Omit<Equipo, 'id' | 'createdAt' | 'updatedAt'>): Promise<boolean> => {
    set({ isLoading: true, error: null });

    try {
      const response = await fetch('/api/equipos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(equipo),
      });

      const data: ApiResponse<Equipo> = await response.json();

      if (!response.ok || !data.success) {
        set({
          isLoading: false,
          error: data.error || 'Error al crear equipo',
        });
        return false;
      }

      // Refresh the list after creating
      await get().fetchEquipos();

      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Error de conexión',
      });
      return false;
    }
  },

  updateEquipo: async (id: string, data: Partial<Equipo>): Promise<boolean> => {
    set({ isLoading: true, error: null });

    try {
      const response = await fetch(`/api/equipos/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result: ApiResponse<Equipo> = await response.json();

      if (!response.ok || !result.success) {
        set({
          isLoading: false,
          error: result.error || 'Error al actualizar equipo',
        });
        return false;
      }

      // Update local state
      const { equipos, selectedEquipo } = get();
      set({
        equipos: equipos.map((eq) => (eq.id === id ? { ...eq, ...data } : eq)),
        selectedEquipo: selectedEquipo?.id === id ? { ...selectedEquipo, ...data } : selectedEquipo,
        isLoading: false,
      });

      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Error de conexión',
      });
      return false;
    }
  },

  deleteEquipo: async (id: string): Promise<boolean> => {
    set({ isLoading: true, error: null });

    try {
      const response = await fetch(`/api/equipos/${id}`, {
        method: 'DELETE',
      });

      const data: ApiResponse<void> = await response.json();

      if (!response.ok || !data.success) {
        set({
          isLoading: false,
          error: data.error || 'Error al eliminar equipo',
        });
        return false;
      }

      // Remove from local state
      const { equipos, selectedEquipo } = get();
      set({
        equipos: equipos.filter((eq) => eq.id !== id),
        selectedEquipo: selectedEquipo?.id === id ? null : selectedEquipo,
        isLoading: false,
      });

      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Error de conexión',
      });
      return false;
    }
  },

  refreshEquipos: async (): Promise<void> => {
    await get().fetchEquipos();
  },
}));

// ==========================================
// Selector Hooks
// ==========================================

export const useEquipos = () => useEquiposStore((state) => state.equipos);
export const useSelectedEquipo = () => useEquiposStore((state) => state.selectedEquipo);
export const useEquiposFilters = () => useEquiposStore((state) => state.filters);
export const useEquiposLoading = () => useEquiposStore((state) => state.isLoading);
export const useEquiposError = () => useEquiposStore((state) => state.error);
export const useEquiposPagination = () =>
  useEquiposStore((state) => ({
    total: state.total,
    page: state.page,
    pageSize: state.pageSize,
  }));

// ==========================================
// Filter Helpers
// ==========================================

export const getAvailableCategories = (equipos: Equipo[]): string[] => {
  const categories = new Set(equipos.map((eq) => eq.categoria));
  return Array.from(categories).sort();
};

export const getEquiposByStatus = (equipos: Equipo[], status: EquipoStatus): Equipo[] => {
  return equipos.filter((eq) => eq.estado === status);
};

export const getAvailableEquipos = (equipos: Equipo[]): Equipo[] => {
  return equipos.filter((eq) => eq.estado === 'DISPONIBLE' && eq.activo);
};

export const searchEquipos = (equipos: Equipo[], search: string): Equipo[] => {
  const searchLower = search.toLowerCase();
  return equipos.filter(
    (eq) =>
      eq.nombre.toLowerCase().includes(searchLower) ||
      eq.codigo.toLowerCase().includes(searchLower) ||
      eq.categoria.toLowerCase().includes(searchLower) ||
      (eq.descripcion?.toLowerCase().includes(searchLower) ?? false) ||
      (eq.marca?.toLowerCase().includes(searchLower) ?? false) ||
      (eq.modelo?.toLowerCase().includes(searchLower) ?? false)
  );
};
