import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { EquipoStatus } from '@prisma/client';

// GET /api/equipos - Listar todos los equipos activos
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const estado = searchParams.get('estado') as EquipoStatus | null;
    const categoria = searchParams.get('categoria');

    // Construir filtros
    const where: any = {
      activo: true,
    };

    if (estado && Object.values(EquipoStatus).includes(estado)) {
      where.estado = estado;
    }

    if (categoria) {
      where.categoria = categoria;
    }

    // Obtener equipos con conteo de solicitudes
    const equipos = await db.equipo.findMany({
      where,
      include: {
        _count: {
          select: {
            solicitudes: {
              where: {
                estado: {
                  in: ['PENDIENTE', 'APROBADA', 'ENTREGADO'],
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Formatear respuesta
    const equiposFormateados = equipos.map((equipo) => ({
      ...equipo,
      solicitudesActivas: equipo._count.solicitudes,
      _count: undefined,
    }));

    return NextResponse.json({
      success: true,
      data: equiposFormateados,
      total: equiposFormateados.length,
    });
  } catch (error) {
    console.error('Error al obtener equipos:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Error al obtener la lista de equipos.',
      },
      { status: 500 }
    );
  }
}

// POST /api/equipos - Crear nuevo equipo (solo administradores)
export async function POST(request: NextRequest) {
  try {
    // Verificar autenticación y rol de administrador
    const authResult = await requireAuth(request, ['ADMIN']);

    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.statusCode }
      );
    }

    const body = await request.json();
    const {
      codigo,
      nombre,
      descripcion,
      categoria,
      marca,
      modelo,
      numeroSerie,
      estado,
      imagen,
      ubicacion,
      observaciones,
    } = body;

    // Validar campos requeridos
    if (!codigo || !nombre || !categoria) {
      return NextResponse.json(
        {
          success: false,
          error: 'Los campos código, nombre y categoría son obligatorios.',
        },
        { status: 400 }
      );
    }

    // Verificar que el código no exista
    const equipoExistente = await db.equipo.findUnique({
      where: { codigo },
    });

    if (equipoExistente) {
      return NextResponse.json(
        {
          success: false,
          error: 'Ya existe un equipo con ese código.',
        },
        { status: 400 }
      );
    }

    // Validar estado si se proporciona
    let estadoValue: EquipoStatus = EquipoStatus.DISPONIBLE;
    if (estado && Object.values(EquipoStatus).includes(estado)) {
      estadoValue = estado;
    }

    // Crear el equipo
    const nuevoEquipo = await db.equipo.create({
      data: {
        codigo,
        nombre,
        descripcion: descripcion || null,
        categoria,
        marca: marca || null,
        modelo: modelo || null,
        numeroSerie: numeroSerie || null,
        estado: estadoValue,
        imagen: imagen || null,
        ubicacion: ubicacion || null,
        observaciones: observaciones || null,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Equipo creado exitosamente.',
        data: nuevoEquipo,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error al crear equipo:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Error al crear el equipo.',
      },
      { status: 500 }
    );
  }
}
