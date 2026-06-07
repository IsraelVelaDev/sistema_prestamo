import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { EquipoStatus } from '@prisma/client';

// GET /api/equipos/[id] - Obtener detalles de un equipo
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const equipo = await db.equipo.findFirst({
      where: {
        id,
        activo: true,
      },
      include: {
        solicitudes: {
          where: {
            estado: {
              in: ['PENDIENTE', 'APROBADA', 'ENTREGADO'],
            },
          },
          select: {
            id: true,
            codigo: true,
            fechaInicio: true,
            fechaFin: true,
            estado: true,
            usuario: {
              select: {
                id: true,
                nombre: true,
                apellido: true,
                email: true,
              },
            },
          },
          orderBy: {
            fechaInicio: 'desc',
          },
          take: 10,
        },
        _count: {
          select: {
            solicitudes: true,
            devoluciones: true,
          },
        },
      },
    });

    if (!equipo) {
      return NextResponse.json(
        {
          success: false,
          error: 'Equipo no encontrado.',
        },
        { status: 404 }
      );
    }

    // Formatear respuesta
    const equipoFormateado = {
      ...equipo,
      totalSolicitudes: equipo._count.solicitudes,
      totalDevoluciones: equipo._count.devoluciones,
      _count: undefined,
    };

    return NextResponse.json({
      success: true,
      data: equipoFormateado,
    });
  } catch (error) {
    console.error('Error al obtener equipo:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Error al obtener los detalles del equipo.',
      },
      { status: 500 }
    );
  }
}

// PUT /api/equipos/[id] - Actualizar equipo (solo administradores)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Verificar autenticación y rol de administrador
    const authResult = await requireAuth(request, ['ADMIN']);

    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.statusCode }
      );
    }

    const { id } = await params;
    const body = await request.json();

    // Verificar que el equipo existe
    const equipoExistente = await db.equipo.findFirst({
      where: {
        id,
        activo: true,
      },
    });

    if (!equipoExistente) {
      return NextResponse.json(
        {
          success: false,
          error: 'Equipo no encontrado.',
        },
        { status: 404 }
      );
    }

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

    // Si se está cambiando el código, verificar que no exista otro equipo con ese código
    if (codigo && codigo !== equipoExistente.codigo) {
      const codigoExistente = await db.equipo.findUnique({
        where: { codigo },
      });

      if (codigoExistente) {
        return NextResponse.json(
          {
            success: false,
            error: 'Ya existe otro equipo con ese código.',
          },
          { status: 400 }
        );
      }
    }

    // Validar estado si se proporciona
    let estadoValue: EquipoStatus | undefined;
    if (estado) {
      if (!Object.values(EquipoStatus).includes(estado)) {
        return NextResponse.json(
          {
            success: false,
            error: 'Estado de equipo no válido.',
          },
          { status: 400 }
        );
      }
      estadoValue = estado;
    }

    // Actualizar el equipo
    const equipoActualizado = await db.equipo.update({
      where: { id },
      data: {
        ...(codigo && { codigo }),
        ...(nombre && { nombre }),
        descripcion: descripcion !== undefined ? descripcion : undefined,
        ...(categoria && { categoria }),
        marca: marca !== undefined ? marca : undefined,
        modelo: modelo !== undefined ? modelo : undefined,
        numeroSerie: numeroSerie !== undefined ? numeroSerie : undefined,
        ...(estadoValue && { estado: estadoValue }),
        imagen: imagen !== undefined ? imagen : undefined,
        ubicacion: ubicacion !== undefined ? ubicacion : undefined,
        observaciones: observaciones !== undefined ? observaciones : undefined,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Equipo actualizado exitosamente.',
      data: equipoActualizado,
    });
  } catch (error) {
    console.error('Error al actualizar equipo:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Error al actualizar el equipo.',
      },
      { status: 500 }
    );
  }
}

// DELETE /api/equipos/[id] - Eliminar equipo (soft delete, solo administradores)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Verificar autenticación y rol de administrador
    const authResult = await requireAuth(request, ['ADMIN']);

    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.statusCode }
      );
    }

    const { id } = await params;

    // Verificar que el equipo existe
    const equipoExistente = await db.equipo.findFirst({
      where: {
        id,
        activo: true,
      },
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
    });

    if (!equipoExistente) {
      return NextResponse.json(
        {
          success: false,
          error: 'Equipo no encontrado.',
        },
        { status: 404 }
      );
    }

    // Verificar si tiene solicitudes activas
    if (equipoExistente._count.solicitudes > 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'No se puede eliminar el equipo porque tiene solicitudes activas.',
        },
        { status: 400 }
      );
    }

    // Soft delete - marcar como inactivo
    await db.equipo.update({
      where: { id },
      data: {
        activo: false,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Equipo eliminado exitosamente.',
    });
  } catch (error) {
    console.error('Error al eliminar equipo:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Error al eliminar el equipo.',
      },
      { status: 500 }
    );
  }
}
