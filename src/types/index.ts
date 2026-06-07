// ==========================================
// Enums - Matching Prisma Schema
// ==========================================

export enum Role {
  ADMIN = 'ADMIN',
  USER = 'USER',
  DIRECTOR = 'DIRECTOR',
}

export enum EquipoStatus {
  DISPONIBLE = 'DISPONIBLE',
  PRESTADO = 'PRESTADO',
  MANTENIMIENTO = 'MANTENIMIENTO',
  BAJA = 'BAJA',
}

export enum SolicitudStatus {
  PENDIENTE = 'PENDIENTE',
  APROBADA = 'APROBADA',
  RECHAZADA = 'RECHAZADA',
  ENTREGADO = 'ENTREGADO',
  DEVUELTO = 'DEVUELTO',
  CANCELADA = 'CANCELADA',
}

// ==========================================
// Entity Interfaces
// ==========================================

export interface Usuario {
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  telefono?: string | null;
  role: Role;
  activo: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface UsuarioWithPassword extends Usuario {
  password: string;
}

export interface Equipo {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  categoria: string;
  marca?: string | null;
  modelo?: string | null;
  numeroSerie?: string | null;
  estado: EquipoStatus;
  imagen?: string | null;
  ubicacion?: string | null;
  observaciones?: string | null;
  activo: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface Solicitud {
  id: string;
  codigo: string;
  fechaInicio: Date | string;
  fechaFin: Date | string;
  fechaDevolucion?: Date | string | null;
  estado: SolicitudStatus;
  motivo: string;
  observaciones?: string | null;
  motivoRechazo?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  usuarioId: string;
  usuario?: Usuario;
  equipoId: string;
  equipo?: Equipo;
  aprobadoPorId?: string | null;
  aprobadoPor?: Usuario | null;
  fechaAprobacion?: Date | string | null;
}

export interface Devolucion {
  id: string;
  fechaDevolucion: Date | string;
  estadoEquipo: string;
  observaciones?: string | null;
  solicitudId: string;
  solicitud?: Solicitud;
  equipoId: string;
  equipo?: Equipo;
  recibidoPorId: string;
  recibidoPor?: Usuario;
}

// ==========================================
// Extended Interfaces with Relations
// ==========================================

export interface SolicitudWithRelations extends Solicitud {
  usuario: Usuario;
  equipo: Equipo;
  aprobadoPor?: Usuario | null;
  devolucion?: Devolucion | null;
}

export interface EquipoWithSolicitudes extends Equipo {
  solicitudes: Solicitud[];
}

export interface UsuarioWithSolicitudes extends Usuario {
  solicitudes: Solicitud[];
  solicitudesAprob: Solicitud[];
  devoluciones: Devolucion[];
}

// ==========================================
// API Response Types
// ==========================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface LoginResponse {
  user: Usuario;
  token?: string;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

// ==========================================
// Filter Types
// ==========================================

export interface EquipoFilters {
  categoria?: string;
  estado?: EquipoStatus;
  search?: string;
}

export interface SolicitudFilters {
  estado?: SolicitudStatus;
  fechaInicio?: Date | string;
  fechaFin?: Date | string;
  usuarioId?: string;
  equipoId?: string;
}

// ==========================================
// Form/DTO Types
// ==========================================

export interface CreateSolicitudDTO {
  equipoId: string;
  fechaInicio: Date | string;
  fechaFin: Date | string;
  motivo: string;
  observaciones?: string;
}

export interface UpdateSolicitudDTO {
  fechaInicio?: Date | string;
  fechaFin?: Date | string;
  motivo?: string;
  observaciones?: string;
  estado?: SolicitudStatus;
  motivoRechazo?: string;
}

export interface CreateEquipoDTO {
  codigo: string;
  nombre: string;
  descripcion?: string;
  categoria: string;
  marca?: string;
  modelo?: string;
  numeroSerie?: string;
  estado?: EquipoStatus;
  imagen?: string;
  ubicacion?: string;
  observaciones?: string;
}

export interface UpdateEquipoDTO {
  nombre?: string;
  descripcion?: string;
  categoria?: string;
  marca?: string;
  modelo?: string;
  numeroSerie?: string;
  estado?: EquipoStatus;
  imagen?: string;
  ubicacion?: string;
  observaciones?: string;
  activo?: boolean;
}

export interface CreateDevolucionDTO {
  solicitudId: string;
  equipoId: string;
  estadoEquipo: string;
  observaciones?: string;
}

// ==========================================
// Dashboard/Stats Types
// ==========================================

export interface DashboardStats {
  totalEquipos: number;
  equiposDisponibles: number;
  equiposPrestados: number;
  equiposMantenimiento: number;
  solicitudesPendientes: number;
  solicitudesAprobadas: number;
  solicitudesActivas: number;
  totalUsuarios: number;
}

export interface SolicitudByStatus {
  estado: SolicitudStatus;
  count: number;
}

export interface EquipoByCategory {
  categoria: string;
  count: number;
}
