import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';

interface LoginRequest {
  email: string;
  password: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: LoginRequest = await request.json();
    const { email, password } = body;

    // Validar que se envíen los campos requeridos
    if (!email || !password) {
      return NextResponse.json(
        { error: 'El correo electrónico y la contraseña son requeridos' },
        { status: 400 }
      );
    }

    // Buscar el usuario por email
    const usuario = await db.usuario.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    // Si no existe el usuario
    if (!usuario) {
      return NextResponse.json(
        { error: 'Credenciales inválidas' },
        { status: 401 }
      );
    }

    // Verificar si el usuario está activo
    if (!usuario.activo) {
      return NextResponse.json(
        { error: 'Su cuenta está desactivada. Contacte al administrador' },
        { status: 403 }
      );
    }

    // Verificar la contraseña
    const passwordValid = await bcrypt.compare(password, usuario.password);

    if (!passwordValid) {
      return NextResponse.json(
        { error: 'Credenciales inválidas' },
        { status: 401 }
      );
    }

    // Crear el objeto de usuario sin la contraseña
    const userResponse = {
      id: usuario.id,
      email: usuario.email,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      telefono: usuario.telefono,
      role: usuario.role,
      activo: usuario.activo,
      createdAt: usuario.createdAt,
      updatedAt: usuario.updatedAt,
    };

    // Crear el token de sesión (JSON simple codificado en base64)
    const sessionData = Buffer.from(
      JSON.stringify({
        id: usuario.id,
        email: usuario.email,
        role: usuario.role,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
      })
    ).toString('base64');

    // Crear la respuesta con el token en el body (para preview environments)
    // y también en cookie (para regular browsers)
    const response = NextResponse.json({
      message: 'Inicio de sesión exitoso',
      user: userResponse,
      token: sessionData, // Include token in response for localStorage storage
    });

    // Establecer cookie HTTP-only con información del usuario
    response.cookies.set('session', sessionData, {
      httpOnly: true,
      secure: false, // Always false for dev/preview environments
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 días
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Error en login:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
