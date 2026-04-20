import { create } from 'zustand';
import type {
  Solicitud,
  SolicitudWithRelations,
  SolicitudFilters,
  SolicitudStatus,
  CreateSolicitudDTO,
  UpdateSolicitudDTO,
  ApiResponse,
  PaginatedResponse,
} from '@/types';

// ==========================================
// Solicitudes Store Types
// ==========================================

interface SolicitudesState {
  solicitudes: Solicitud[];
  selectedSolicitud: SolicitudWithRelations | null;
  filters: SolicitudFilters;
  isLoading: boolean;
  error: string | null;
  total: number;
  page: number;
  pageSize: number;
}

interface SolicitudesActions {
  fetchSolicitudes: () => Promise<void>;
  fetchSolicitudById: (id: string) => Promise<SolicitudWithRelations | null>;
  selectSolicitud: (solicitud: SolicitudWithRelations | null) => void;
  createSolicitud: (data: CreateSolicitudDTO) => Promise<Solicitud | null>;
  updateSolicitud: (id: string, data: UpdateSolicitudDTO) => Promise<boolean>;
  approveSolicitud: (id: string, observaciones?: string) => Promise<boolean>;
  rejectSolicitud: (id: string, motivoRechazo: string) => Promise<boolean>;
  deliverSolicitud: (id: string) => Promise<boolean>;
  cancelSolicitud: (id: string) => Promise<boolean>;
  setFilters: (filters: Partial<SolicitudFilters>) => void;
  clearFilters: () => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  refreshSolicitudes: () => Promise<void>;
}

interface SolicitudesStore extends SolicitudesState, SolicitudesActions {}

// ==========================================
// Initial State
// ==========================================

const initialState: SolicitudesState = {
  solicitudes: [],
  selectedSolicitud: null,
  filters: {
    estado: undefined,
    fechaInicio: undefined,
    fechaFin: undefined,
    usuarioId: undefined,
    equipoId: undefined,
  },
  isLoading: false,
  error: null,
  total: 0,
  page: 1,
  pageSize: 10,
};

// ==========================================
// Solicitudes Store
// ==========================================

export const useSolicitudesStore = create<SolicitudesStore>((set, get) => ({
  ...initialState,

  fetchSolicitudes: async (): Promise<void> => {
    set({ isLoading: true, error: null });

    const { filters, page, pageSize } = get();

    try {
      const params = new URLSearchParams();

      if (filters.estado) {
        params.append('estado', filters.estado);
      }
      if (filters.fechaInicio) {
        params.append('fechaInicio', new Date(filters.fechaInicio).toISOString());
      }
      if (filters.fechaFin) {
        params.append('fechaFin', new Date(filters.fechaFin).toISOString());
      }
      if (filters.usuarioId) {
        params.append('usuarioId', filters.usuarioId);
      }
      if (filters.equipoId) {
        params.append('equipoId', filters.equipoId);
      }
      params.append('page', page.toString());
      params.append('pageSize', pageSize.toString());

      const response = await fetch(`/api/solicitudes?${params.toString()}`);
      const data: ApiResponse<PaginatedResponse<Solicitud>> = await response.json();

      if (!response.ok || !data.success || !data.data) {
        set({
          isLoading: false,
          error: data.error || 'Error al obtener solicitudes',
        });
        return;
      }

      set({
        solicitudes: data.data.data,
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

  fetchSolicitudById: async (id: string): Promise<SolicitudWithRelations | null> => {
    set({ isLoading: true, error: null });

    try {
      const response = await fetch(`/api/solicitudes/${id}`);
      const data: ApiResponse<SolicitudWithRelations> = await response.json();

      if (!response.ok || !data.success || !data.data) {
        set({
          isLoading: false,
          error: data.error || 'Error al obtener solicitud',
        });
        return null;
      }

      set({
        selectedSolicitud: data.data,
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

  selectSolicitud: (solicitud: SolicitudWithRelations | null) => {
    set({ selectedSolicitud: solicitud });
  },

  createSolicitud: async (data: CreateSolicitudDTO): Promise<Solicitud | null> => {
    set({ isLoading: true, error: null });

    try {
      const response = await fetch('/api/solicitudes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result: ApiResponse<Solicitud> = await response.json();

      if (!response.ok || !result.success || !result.data) {
        set({
          isLoading: false,
          error: result.error || 'Error al crear solicitud',
        });
        return null;
      }

      // Refresh the list after creating
      await get().fetchSolicitudes();

      return result.data;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Error de conexión',
      });
      return null;
    }
  },

  updateSolicitud: async (id: string, data: UpdateSolicitudDTO): Promise<boolean> => {
    set({ isLoading: true, error: null });

    try {
      const response = await fetch(`/api/solicitudes/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result: ApiResponse<Solicitud> = await response.json();

      if (!response.ok || !result.success) {
        set({
          isLoading: false,
          error: result.error || 'Error al actualizar solicitud',
        });
        return false;
      }

      // Update local state
      const { solicitudes, selectedSolicitud } = get();
      set({
        solicitudes: solicitudes.map((sol) =>
          sol.id === id ? { ...sol, ...data } : sol
        ),
        selectedSolicitud:
          selectedSolicitud?.id === id
            ? { ...selectedSolicitud, ...data }
            : selectedSolicitud,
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

  approveSolicitud: async (id: string, observaciones?: string): Promise<boolean> => {
    set({ isLoading: true, error: null });

    try {
      const response = await fetch(`/api/solicitudes/${id}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ observaciones }),
      });

      const result: ApiResponse<Solicitud> = await response.json();

      if (!response.ok || !result.success) {
        set({
          isLoading: false,
          error: result.error || 'Error al aprobar solicitud',
        });
        return false;
      }

      // Update local state
      await get().fetchSolicitudes();

      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Error de conexión',
      });
      return false;
    }
  },

  rejectSolicitud: async (id: string, motivoRechazo: string): Promise<boolean> => {
    set({ isLoading: true, error: null });

    try {
      const response = await fetch(`/api/solicitudes/${id}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ motivoRechazo }),
      });

      const result: ApiResponse<Solicitud> = await response.json();

      if (!response.ok || !result.success) {
        set({
          isLoading: false,
          error: result.error || 'Error al rechazar solicitud',
        });
        return false;
      }

      // Refresh the list
      await get().fetchSolicitudes();

      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Error de conexión',
      });
      return false;
    }
  },

  deliverSolicitud: async (id: string): Promise<boolean> => {
    set({ isLoading: true, error: null });

    try {
      const response = await fetch(`/api/solicitudes/${id}/deliver`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result: ApiResponse<Solicitud> = await response.json();

      if (!response.ok || !result.success) {
        set({
          isLoading: false,
          error: result.error || 'Error al entregar equipo',
        });
        return false;
      }

      // Refresh the list
      await get().fetchSolicitudes();

      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Error de conexión',
      });
      return false;
    }
  },

  cancelSolicitud: async (id: string): Promise<boolean> => {
    set({ isLoading: true, error: null });

    try {
      const response = await fetch(`/api/solicitudes/${id}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result: ApiResponse<Solicitud> = await response.json();

      if (!response.ok || !result.success) {
        set({
          isLoading: false,
          error: result.error || 'Error al cancelar solicitud',
        });
        return false;
      }

      // Refresh the list
      await get().fetchSolicitudes();

      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Error de conexión',
      });
      return false;
    }
  },

  setFilters: (newFilters: Partial<SolicitudFilters>) => {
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

  refreshSolicitudes: async (): Promise<void> => {
    await get().fetchSolicitudes();
  },
}));

// ==========================================
// Selector Hooks
// ==========================================

export const useSolicitudes = () => useSolicitudesStore((state) => state.solicitudes);
export const useSelectedSolicitud = () => useSolicitudesStore((state) => state.selectedSolicitud);
export const useSolicitudesFilters = () => useSolicitudesStore((state) => state.filters);
export const useSolicitudesLoading = () => useSolicitudesStore((state) => state.isLoading);
export const useSolicitudesError = () => useSolicitudesStore((state) => state.error);
export const useSolicitudesPagination = () =>
  useSolicitudesStore((state) => ({
    total: state.total,
    page: state.page,
    pageSize: state.pageSize,
  }));

// ==========================================
// Filter Helpers
// ==========================================

export const getSolicitudesByStatus = (solicitudes: Solicitud[], status: SolicitudStatus): Solicitud[] => {
  return solicitudes.filter((sol) => sol.estado === status);
};

export const getPendingSolicitudes = (solicitudes: Solicitud[]): Solicitud[] => {
  return solicitudes.filter((sol) => sol.estado === 'PENDIENTE');
};

export const getActiveSolicitudes = (solicitudes: Solicitud[]): Solicitud[] => {
  return solicitudes.filter((sol) =>
    ['PENDIENTE', 'APROBADA', 'ENTREGADO'].includes(sol.estado)
  );
};

export const getOverdueSolicitudes = (solicitudes: Solicitud[]): Solicitud[] => {
  const now = new Date();
  return solicitudes.filter((sol) => {
    if (sol.estado !== 'ENTREGADO') return false;
    const fechaFin = new Date(sol.fechaFin);
    return fechaFin < now;
  });
};

export const getSolicitudesByUser = (solicitudes: Solicitud[], usuarioId: string): Solicitud[] => {
  return solicitudes.filter((sol) => sol.usuarioId === usuarioId);
};

export const getSolicitudesByEquipo = (solicitudes: Solicitud[], equipoId: string): Solicitud[] => {
  return solicitudes.filter((sol) => sol.equipoId === equipoId);
};

// ==========================================
// Status Helpers
// ==========================================

export const getStatusLabel = (status: SolicitudStatus): string => {
  const labels: Record<SolicitudStatus, string> = {
    PENDIENTE: 'Pendiente',
    APROBADA: 'Aprobada',
    RECHAZADA: 'Rechazada',
    ENTREGADO: 'Entregado',
    DEVUELTO: 'Devuelto',
    CANCELADA: 'Cancelada',
  };
  return labels[status] || status;
};

export const getStatusColor = (status: SolicitudStatus): string => {
  const colors: Record<SolicitudStatus, string> = {
    PENDIENTE: 'bg-yellow-100 text-yellow-800',
    APROBADA: 'bg-green-100 text-green-800',
    RECHAZADA: 'bg-red-100 text-red-800',
    ENTREGADO: 'bg-blue-100 text-blue-800',
    DEVUELTO: 'bg-gray-100 text-gray-800',
    CANCELADA: 'bg-gray-100 text-gray-600',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
};

export const canEditSolicitud = (solicitud: Solicitud): boolean => {
  return solicitud.estado === 'PENDIENTE';
};

export const canCancelSolicitud = (solicitud: Solicitud): boolean => {
  return ['PENDIENTE', 'APROBADA'].includes(solicitud.estado);
};

export const canApproveSolicitud = (solicitud: Solicitud): boolean => {
  return solicitud.estado === 'PENDIENTE';
};

export const canDeliverSolicitud = (solicitud: Solicitud): boolean => {
  return solicitud.estado === 'APROBADA';
};

export const canReturnSolicitud = (solicitud: Solicitud): boolean => {
  return solicitud.estado === 'ENTREGADO';
};
