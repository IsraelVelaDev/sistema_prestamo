import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import type { Role } from '@prisma/client';

// ==========================================
// Session Types
// ==========================================

export interface SessionData {
  id: string;
  email: string;
  role: Role;
  nombre: string;
  apellido: string;
}

export interface AuthResult {
  success: boolean;
  user?: SessionData;
  error?: string;
}

// ==========================================
// Cookie-based Session Management
// ==========================================

/**
 * Extrae la información de sesión desde la cookie
 */
export function getSessionFromCookie(request: NextRequest): SessionData | null {
  try {
    const sessionCookie = request.cookies.get('session');
    if (!sessionCookie) {
      return null;
    }

    const decodedSession = Buffer.from(
      sessionCookie.value,
      'base64'
    ).toString('utf-8');

    return JSON.parse(decodedSession) as SessionData;
  } catch (error) {
    console.error('Error al decodificar sesión:', error);
    return null;
  }
}

/**
 * Obtiene el usuario actual desde la cookie de sesión
 * Para uso en API Routes
 */
export async function getCurrentUser(): Promise<AuthResult> {
  try {
    // En API Routes, necesitamos obtener la cookie manualmente
    // Esta función se usa en el servidor
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');

    if (!sessionCookie) {
      return { success: false, error: 'No autenticado' };
    }

    const decodedSession = Buffer.from(
      sessionCookie.value,
      'base64'
    ).toString('utf-8');

    const session = JSON.parse(decodedSession) as SessionData;

    // Verify user still exists and is active
    const user = await db.usuario.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        role: true,
        activo: true,
      },
    });

    if (!user || !user.activo) {
      return { success: false, error: 'Usuario no encontrado o inactivo' };
    }

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        nombre: user.nombre,
        apellido: user.apellido,
      },
    };
  } catch (error) {
    console.error('Error getting current user:', error);
    return { success: false, error: 'Error de autenticación' };
  }
}

// ==========================================
// Role-based Authorization
// ==========================================

/**
 * Verifica si el usuario tiene uno de los roles permitidos
 */
export function hasRequiredRole(
  session: SessionData | null,
  allowedRoles: Role[]
): boolean {
  if (!session) return false;
  return allowedRoles.includes(session.role);
}

/**
 * Verifica si el usuario es administrador
 */
export function isAdmin(session: SessionData | null): boolean {
  return session?.role === 'ADMIN';
}

/**
 * Verifica si el usuario es director
 */
export function isDirector(session: SessionData | null): boolean {
  return session?.role === 'DIRECTOR';
}

/**
 * Verifica si el usuario es un usuario regular
 */
export function isUser(session: SessionData | null): boolean {
  return session?.role === 'USER';
}

/**
 * Verifica si el usuario puede ver todas las solicitudes
 * (Admin y Director)
 */
export function canViewAllSolicitudes(session: SessionData | null): boolean {
  return hasRequiredRole(session, ['ADMIN', 'DIRECTOR']);
}

/**
 * Verifica si el usuario puede gestionar equipos
 * (Solo Admin)
 */
export function canManageEquipos(session: SessionData | null): boolean {
  return hasRequiredRole(session, ['ADMIN']);
}

/**
 * Verifica si el usuario puede aprobar solicitudes
 * (Solo Admin)
 */
export function canApproveSolicitudes(session: SessionData | null): boolean {
  return hasRequiredRole(session, ['ADMIN']);
}

/**
 * Verifica si el usuario puede ver reportes
 * (Admin y Director)
 */
export function canViewReports(session: SessionData | null): boolean {
  return hasRequiredRole(session, ['ADMIN', 'DIRECTOR']);
}

/**
 * Verifica si el usuario puede registrar devoluciones
 * (Solo Admin)
 */
export function canRegisterDevoluciones(session: SessionData | null): boolean {
  return hasRequiredRole(session, ['ADMIN']);
}

// ==========================================
// API Route Authentication Helper
// ==========================================

interface AuthCheckResult {
  success: boolean;
  user?: SessionData;
  error?: string;
  statusCode?: number;
}

/**
 * Verifica autenticación para API Routes
 * @param request - Next.js request object
 * @param allowedRoles - Array of allowed roles (optional, defaults to all authenticated users)
 */
export async function requireAuth(
  request: NextRequest,
  allowedRoles?: Role[]
): Promise<AuthCheckResult> {
  try {
    // Get session from cookie
    const session = getSessionFromCookie(request);
    
    if (!session) {
      return {
        success: false,
        error: 'No autenticado',
        statusCode: 401,
      };
    }

    // Verify user exists and is active
    const user = await db.usuario.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        role: true,
        activo: true,
      },
    });

    if (!user || !user.activo) {
      return {
        success: false,
        error: 'Usuario no encontrado o inactivo',
        statusCode: 401,
      };
    }

    // Check role if specified
    if (allowedRoles && allowedRoles.length > 0) {
      if (!allowedRoles.includes(user.role)) {
        return {
          success: false,
          error: 'No tiene permisos para realizar esta acción',
          statusCode: 403,
        };
      }
    }

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        nombre: user.nombre,
        apellido: user.apellido,
      },
    };
  } catch (error) {
    console.error('Error in requireAuth:', error);
    return {
      success: false,
      error: 'Error de autenticación',
      statusCode: 500,
    };
  }
}

/**
 * Wrapper para respuestas de error de autenticación
 */
export function unauthorizedResponse(message: string = 'No autorizado'): NextResponse {
  return NextResponse.json(
    { success: false, error: message },
    { status: 401 }
  );
}

/**
 * Wrapper para respuestas de error de permisos
 */
export function forbiddenResponse(message: string = 'No tiene permisos'): NextResponse {
  return NextResponse.json(
    { success: false, error: message },
    { status: 403 }
  );
}
