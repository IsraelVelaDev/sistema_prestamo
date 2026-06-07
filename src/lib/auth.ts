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
// Token Helpers
// ==========================================

/**
 * Decodifica un token de sesión (base64)
 */
function decodeSessionToken(token: string): SessionData | null {
  try {
    const decodedSession = Buffer.from(token, 'base64').toString('utf-8');
    return JSON.parse(decodedSession) as SessionData;
  } catch (error) {
    console.error('Error al decodificar token:', error);
    return null;
  }
}

/**
 * Obtiene el token de sesión del header Authorization o de las cookies
 */
function getSessionToken(request: NextRequest): string | null {
  // First, try Authorization header (for preview environments)
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  // Fallback to cookie
  const sessionCookie = request.cookies.get('session');
  if (sessionCookie) {
    return sessionCookie.value;
  }

  return null;
}

// ==========================================
// Cookie-based Session Management
// ==========================================

/**
 * Extrae la información de sesión desde la cookie
 */
export function getSessionFromCookie(request: NextRequest): SessionData | null {
  const token = getSessionToken(request);
  if (!token) return null;
  return decodeSessionToken(token);
}

/**
 * Obtiene el usuario actual desde la cookie de sesión o header Authorization
 * Para uso en API Routes
 */
export async function getCurrentUser(): Promise<AuthResult> {
  try {
    // Try to get token from Authorization header first
    const { headers } = await import('next/headers');
    const headersList = await headers();
    const authHeader = headersList.get('authorization');
    
    let session: SessionData | null = null;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      session = decodeSessionToken(token);
    }
    
    // Fallback to cookie if no Authorization header
    if (!session) {
      const { cookies } = await import('next/headers');
      const cookieStore = await cookies();
      const sessionCookie = cookieStore.get('session');
      
      if (!sessionCookie) {
        return { success: false, error: 'No autenticado' };
      }
      
      session = decodeSessionToken(sessionCookie.value);
    }

    if (!session) {
      return { success: false, error: 'Sesión inválida' };
    }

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
 * Verifica que el usuario autenticado sea administrador
 * Para uso en API Routes sin pasar el request directamente
 */
export async function requireAdmin(): Promise<AuthCheckResult> {
  try {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');

    let session: SessionData | null = null;

    // Try Authorization header first
    const { headers } = await import('next/headers');
    const headersList = await headers();
    const authHeader = headersList.get('authorization');

    if (authHeader && authHeader.startsWith('Bearer ')) {
      session = decodeSessionToken(authHeader.substring(7));
    }

    if (!session && sessionCookie) {
      session = decodeSessionToken(sessionCookie.value);
    }

    if (!session) {
      return { success: false, error: 'No autenticado', statusCode: 401 };
    }

    const user = await db.usuario.findUnique({
      where: { id: session.id },
      select: { id: true, email: true, nombre: true, apellido: true, role: true, activo: true },
    });

    if (!user || !user.activo) {
      return { success: false, error: 'Usuario no encontrado o inactivo', statusCode: 401 };
    }

    if (user.role !== 'ADMIN') {
      return { success: false, error: 'Se requieren permisos de administrador', statusCode: 403 };
    }

    return {
      success: true,
      user: { id: user.id, email: user.email, role: user.role, nombre: user.nombre, apellido: user.apellido },
    };
  } catch (error) {
    console.error('Error in requireAdmin:', error);
    return { success: false, error: 'Error de autenticación', statusCode: 500 };
  }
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
    // Get session from cookie or Authorization header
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
