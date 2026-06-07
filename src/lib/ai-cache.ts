/**
 * AI Assistant Cache System
 * Pre-processes and caches system data to reduce AI response time
 */

import { db } from '@/lib/db';
import { SolicitudStatus, EquipoStatus } from '@prisma/client';

// Cache configuration
const CACHE_TTL = {
  EQUIPMENT_STATS: 60 * 1000,      // 1 minute
  EQUIPMENT_LIST: 60 * 1000,        // 1 minute
  PENDING_REQUESTS: 30 * 1000,      // 30 seconds
  USER_STATS: 60 * 1000,            // 1 minute
  SYSTEM_SUMMARY: 30 * 1000,        // 30 seconds
};

// Cache storage
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

function getFromCache<T>(key: string): T | null {
  const entry = cache.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;
  
  if (Date.now() - entry.timestamp > entry.ttl) {
    cache.delete(key);
    return null;
  }
  
  return entry.data;
}

function setCache<T>(key: string, data: T, ttl: number): void {
  cache.set(key, {
    data,
    timestamp: Date.now(),
    ttl,
  });
}

// ==========================================
// Equipment Statistics (cached)
// ==========================================

interface EquipmentStats {
  totalEquipos: number;
  equiposDisponibles: number;
  equiposPrestados: number;
  equiposMantenimiento: number;
  porCategoria: {
    categoria: string;
    total: number;
    disponibles: number;
  }[];
  lastUpdated: Date;
}

export async function getEquipmentStats(): Promise<EquipmentStats> {
  const cacheKey = 'equipment_stats';
  const cached = getFromCache<EquipmentStats>(cacheKey);
  if (cached) return cached;

  const [totalEquipos, equiposDisponibles, equiposPrestados, equiposMantenimiento] = 
    await Promise.all([
      db.equipo.count({ where: { activo: true } }),
      db.equipo.count({ where: { activo: true, estado: EquipoStatus.DISPONIBLE } }),
      db.equipo.count({ where: { activo: true, estado: EquipoStatus.PRESTADO } }),
      db.equipo.count({ where: { activo: true, estado: EquipoStatus.MANTENIMIENTO } }),
    ]);

  const [porCategoria, disponiblesPorCategoria] = await Promise.all([
    db.equipo.groupBy({
      by: ['categoria'],
      where: { activo: true },
      _count: { id: true },
    }),
    db.equipo.groupBy({
      by: ['categoria'],
      where: { activo: true, estado: EquipoStatus.DISPONIBLE },
      _count: { id: true },
    }),
  ]);

  const result: EquipmentStats = {
    totalEquipos,
    equiposDisponibles,
    equiposPrestados,
    equiposMantenimiento,
    porCategoria: porCategoria.map(c => ({
      categoria: c.categoria,
      total: c._count.id,
      disponibles: disponiblesPorCategoria.find(d => d.categoria === c.categoria)?._count.id || 0,
    })),
    lastUpdated: new Date(),
  };

  setCache(cacheKey, result, CACHE_TTL.EQUIPMENT_STATS);
  return result;
}

// ==========================================
// Equipment List (cached)
// ==========================================

interface EquipmentItem {
  id: string;
  codigo: string;
  nombre: string;
  categoria: string;
  marca: string | null;
  modelo: string | null;
  estado: string;
}

export async function getAvailableEquipment(): Promise<EquipmentItem[]> {
  const cacheKey = 'available_equipment';
  const cached = getFromCache<EquipmentItem[]>(cacheKey);
  if (cached) return cached;

  const equipos = await db.equipo.findMany({
    where: { activo: true, estado: EquipoStatus.DISPONIBLE },
    select: {
      id: true,
      codigo: true,
      nombre: true,
      categoria: true,
      marca: true,
      modelo: true,
      estado: true,
    },
    orderBy: { categoria: 'asc' },
  });

  setCache(cacheKey, equipos, CACHE_TTL.EQUIPMENT_LIST);
  return equipos;
}

// ==========================================
// Pending Requests (cached for shorter time)
// ==========================================

interface PendingRequest {
  id: string;
  codigo: string;
  motivo: string;
  createdAt: Date;
  usuario: { nombre: string; apellido: string; email: string };
  equipo: { codigo: string; nombre: string; categoria: string };
}

export async function getPendingRequests(): Promise<PendingRequest[]> {
  const cacheKey = 'pending_requests';
  const cached = getFromCache<PendingRequest[]>(cacheKey);
  if (cached) return cached;

  const solicitudes = await db.solicitud.findMany({
    where: { estado: SolicitudStatus.PENDIENTE },
    select: {
      id: true,
      codigo: true,
      motivo: true,
      createdAt: true,
      usuario: { select: { nombre: true, apellido: true, email: true } },
      equipo: { select: { codigo: true, nombre: true, categoria: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 15,
  });

  setCache(cacheKey, solicitudes, CACHE_TTL.PENDING_REQUESTS);
  return solicitudes;
}

// ==========================================
// Request Counts (cached)
// ==========================================

interface RequestCounts {
  pendientes: number;
  aprobadas: number;
  entregadas: number;
  rechazadas: number;
}

export async function getRequestCounts(): Promise<RequestCounts> {
  const cacheKey = 'request_counts';
  const cached = getFromCache<RequestCounts>(cacheKey);
  if (cached) return cached;

  const [pendientes, aprobadas, entregadas, rechazadas] = await Promise.all([
    db.solicitud.count({ where: { estado: SolicitudStatus.PENDIENTE } }),
    db.solicitud.count({ where: { estado: SolicitudStatus.APROBADA } }),
    db.solicitud.count({ where: { estado: SolicitudStatus.ENTREGADO } }),
    db.solicitud.count({ where: { estado: SolicitudStatus.RECHAZADA } }),
  ]);

  const result = { pendientes, aprobadas, entregadas, rechazadas };
  setCache(cacheKey, result, CACHE_TTL.SYSTEM_SUMMARY);
  return result;
}

// ==========================================
// User Active Loans (NOT cached - user specific)
// ==========================================

export async function getUserActiveLoans(userId: string): Promise<{
  count: number;
  pendientes: { equipo: { nombre: string; categoria: string }; codigo: string }[];
  activos: { equipo: { nombre: string; categoria: string }; estado: string }[];
}> {
  const count = await db.solicitud.count({
    where: {
      usuarioId: userId,
      estado: { in: [SolicitudStatus.PENDIENTE, SolicitudStatus.APROBADA, SolicitudStatus.ENTREGADO] },
    },
  });

  const [pendientes, activos] = await Promise.all([
    db.solicitud.findMany({
      where: { usuarioId: userId, estado: SolicitudStatus.PENDIENTE },
      select: { codigo: true, equipo: { select: { nombre: true, categoria: true } } },
    }),
    db.solicitud.findMany({
      where: { usuarioId: userId, estado: { in: [SolicitudStatus.APROBADA, SolicitudStatus.ENTREGADO] } },
      select: { estado: true, equipo: { select: { nombre: true, categoria: true } } },
    }),
  ]);

  return { count, pendientes, activos };
}

// ==========================================
// Users with Most Loans (cached)
// ==========================================

interface UserLoanStats {
  id: string;
  nombre: string;
  apellido: string;
  email: string;
  prestamosActivos: number;
}

export async function getUsersWithMostLoans(): Promise<UserLoanStats[]> {
  const cacheKey = 'users_most_loans';
  const cached = getFromCache<UserLoanStats[]>(cacheKey);
  if (cached) return cached;

  const usuarios = await db.usuario.findMany({
    where: { activo: true, role: 'USER' },
    select: {
      id: true,
      nombre: true,
      apellido: true,
      email: true,
      _count: {
        select: {
          solicitudes: {
            where: {
              estado: { in: [SolicitudStatus.PENDIENTE, SolicitudStatus.APROBADA, SolicitudStatus.ENTREGADO] },
            },
          },
        },
      },
    },
    orderBy: { solicitudes: { _count: 'desc' } },
    take: 5,
  });

  const result = usuarios.map(u => ({
    id: u.id,
    nombre: u.nombre,
    apellido: u.apellido,
    email: u.email,
    prestamosActivos: u._count.solicitudes,
  }));

  setCache(cacheKey, result, CACHE_TTL.USER_STATS);
  return result;
}

// ==========================================
// Overdue Returns (cached)
// ==========================================

interface OverdueReturn {
  id: string;
  codigo: string;
  fechaFin: Date;
  diasRetraso: number;
  usuario: { nombre: string; apellido: string; email: string };
  equipo: { codigo: string; nombre: string };
}

export async function getOverdueReturns(): Promise<{ count: number; items: OverdueReturn[] }> {
  const cacheKey = 'overdue_returns';
  const cached = getFromCache<{ count: number; items: OverdueReturn[] }>(cacheKey);
  if (cached) return cached;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Find all delivered items where return date has passed
  const solicitudes = await db.solicitud.findMany({
    where: {
      estado: SolicitudStatus.ENTREGADO,
      fechaFin: { lt: today },
    },
    select: {
      id: true,
      codigo: true,
      fechaFin: true,
      usuario: { select: { nombre: true, apellido: true, email: true } },
      equipo: { select: { codigo: true, nombre: true } },
    },
    orderBy: { fechaFin: 'asc' },
  });

  const items = solicitudes.map(s => {
    const diffTime = today.getTime() - new Date(s.fechaFin).getTime();
    const diasRetraso = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return {
      id: s.id,
      codigo: s.codigo,
      fechaFin: s.fechaFin,
      diasRetraso,
      usuario: s.usuario,
      equipo: s.equipo,
    };
  });

  const result = { count: items.length, items };
  setCache(cacheKey, result, CACHE_TTL.PENDING_REQUESTS);
  return result;
}

// ==========================================
// Active Loans (ENTREGADO status - cached)
// ==========================================

interface ActiveLoan {
  id: string;
  codigo: string;
  fechaFin: Date;
  diasRestantes: number;
  esAtrasado: boolean;
  usuario: { nombre: string; apellido: string; email: string };
  equipo: { codigo: string; nombre: string };
}

export async function getActiveLoans(): Promise<{ count: number; items: ActiveLoan[]; atrasados: number }> {
  const cacheKey = 'active_loans';
  const cached = getFromCache<{ count: number; items: ActiveLoan[]; atrasados: number }>(cacheKey);
  if (cached) return cached;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Find all delivered items
  const solicitudes = await db.solicitud.findMany({
    where: {
      estado: SolicitudStatus.ENTREGADO,
    },
    select: {
      id: true,
      codigo: true,
      fechaFin: true,
      usuario: { select: { nombre: true, apellido: true, email: true } },
      equipo: { select: { codigo: true, nombre: true } },
    },
    orderBy: { fechaFin: 'asc' },
  });

  const items = solicitudes.map(s => {
    const fechaFin = new Date(s.fechaFin);
    const diffTime = fechaFin.getTime() - today.getTime();
    const diasRestantes = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const esAtrasado = diasRestantes < 0;
    
    return {
      id: s.id,
      codigo: s.codigo,
      fechaFin: s.fechaFin,
      diasRestantes,
      esAtrasado,
      usuario: s.usuario,
      equipo: s.equipo,
    };
  });

  const atrasados = items.filter(i => i.esAtrasado).length;
  const result = { count: items.length, items, atrasados };
  setCache(cacheKey, result, CACHE_TTL.PENDING_REQUESTS);
  return result;
}

// ==========================================
// Clear Cache (for admin use)
// ==========================================

export function clearCache(): void {
  cache.clear();
}

export function clearCacheKey(key: string): void {
  cache.delete(key);
}
