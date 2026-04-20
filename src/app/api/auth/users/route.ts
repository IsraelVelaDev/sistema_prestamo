import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface SessionData {
  id: string;
  email: string;
  role: string;
  nombre: string;
  apellido: string;
}

function getSessionFromCookie(request: NextRequest): SessionData | null {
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

export async function GET(request: NextRequest) {
  try {
    const session = getSessionFromCookie(request);

    // Verificar autenticación
    if (!session) {
      return NextResponse.json(
        { error: 'No autorizado. Inicie sesión para continuar' },
        { status: 401 }
      );
    }

    // Verificar que sea administrador
    if (session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Acceso denegado. Se requieren permisos de administrador' },
        { status: 403 }
      );
    }

    // Obtener todos los usuarios (sin contraseñas)
    const usuarios = await db.usuario.findMany({
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        telefono: true,
        role: true,
        activo: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            solicitudes: true,
            solicitudesAprob: true,
            devoluciones: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      users: usuarios,
      total: usuarios.length,
    });
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
