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

    if (!session) {
      return NextResponse.json(
        { error: 'No hay sesión activa' },
        { status: 401 }
      );
    }

    // Obtener el usuario actualizado de la base de datos
    const usuario = await db.usuario.findUnique({
      where: { id: session.id },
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
      },
    });

    if (!usuario) {
      // El usuario ya no existe, limpiar cookie
      const response = NextResponse.json(
        { error: 'Usuario no encontrado' },
        { status: 401 }
      );
      response.cookies.set('session', '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 0,
        path: '/',
      });
      return response;
    }

    // Verificar si el usuario está activo
    if (!usuario.activo) {
      const response = NextResponse.json(
        { error: 'Su cuenta está desactivada' },
        { status: 403 }
      );
      response.cookies.set('session', '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 0,
        path: '/',
      });
      return response;
    }

    return NextResponse.json({
      user: usuario,
    });
  } catch (error) {
    console.error('Error al obtener usuario actual:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
