import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser, canViewAllSolicitudes, isAdmin } from '@/lib/auth';
import { SolicitudStatus } from '@prisma/client';

// GET /api/solicitudes/[id] - Get solicitud details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await getCurrentUser();

  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const user = authResult.user;
  const { id } = await params;

  try {
    const solicitud = await db.solicitud.findUnique({
      where: { id },
      include: {
        usuario: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            telefono: true,
          },
        },
        equipo: {
          select: {
            id: true,
            codigo: true,
            nombre: true,
            descripcion: true,
            categoria: true,
            marca: true,
            modelo: true,
            numeroSerie: true,
            ubicacion: true,
            imagen: true,
          },
        },
        aprobadoPor: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
          },
        },
        devolucion: {
          include: {
            recibidoPor: {
              select: {
                id: true,
                nombre: true,
                apellido: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!solicitud) {
      return NextResponse.json(
        { error: 'Solicitud no encontrada' },
        { status: 404 }
      );
    }

    // Check authorization: users can only see their own solicitudes
    if (!canViewAllSolicitudes(user) && solicitud.usuarioId !== user.id) {
      return NextResponse.json(
        { error: 'No tiene permisos para ver esta solicitud' },
        { status: 403 }
      );
    }

    return NextResponse.json(solicitud);
  } catch (error) {
    console.error('Error fetching solicitud:', error);
    return NextResponse.json(
      { error: 'Error al obtener la solicitud' },
      { status: 500 }
    );
  }
}

// PUT /api/solicitudes/[id] - Update solicitud
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await getCurrentUser();

  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const user = authResult.user;
  const { id } = await params;

  try {
    const solicitud = await db.solicitud.findUnique({
      where: { id },
    });

    if (!solicitud) {
      return NextResponse.json(
        { error: 'Solicitud no encontrada' },
        { status: 404 }
      );
    }

    const body = await request.json();

    // Admin can update estado (approve/reject workflow is handled separately)
    if (isAdmin(user)) {
      const { estado, observaciones, motivoRechazo } = body;

      // Validate estado transition
      if (estado) {
        const validTransitions: Record<SolicitudStatus, SolicitudStatus[]> = {
          [SolicitudStatus.PENDIENTE]: [SolicitudStatus.APROBADA, SolicitudStatus.RECHAZADA, SolicitudStatus.CANCELADA],
          [SolicitudStatus.APROBADA]: [SolicitudStatus.ENTREGADO, SolicitudStatus.CANCELADA],
          [SolicitudStatus.RECHAZADA]: [],
          [SolicitudStatus.ENTREGADO]: [SolicitudStatus.DEVUELTO],
          [SolicitudStatus.DEVUELTO]: [],
          [SolicitudStatus.CANCELADA]: [],
        };

        if (!validTransitions[solicitud.estado].includes(estado)) {
          return NextResponse.json(
            { error: `No se puede cambiar el estado de ${solicitud.estado} a ${estado}` },
            { status: 400 }
          );
        }
      }

      const updatedSolicitud = await db.solicitud.update({
        where: { id },
        data: {
          ...(estado && { estado }),
          ...(observaciones !== undefined && { observaciones }),
          ...(motivoRechazo !== undefined && { motivoRechazo }),
        },
        include: {
          usuario: {
            select: {
              id: true,
              nombre: true,
              apellido: true,
              email: true,
            },
          },
          equipo: {
            select: {
              id: true,
              codigo: true,
              nombre: true,
              categoria: true,
            },
          },
        },
      });

      return NextResponse.json(updatedSolicitud);
    }

    // Regular users can only update their own pending solicitudes
    if (solicitud.usuarioId !== user.id) {
      return NextResponse.json(
        { error: 'No tiene permisos para actualizar esta solicitud' },
        { status: 403 }
      );
    }

    // Users can only update PENDIENTE solicitudes
    if (solicitud.estado !== SolicitudStatus.PENDIENTE) {
      return NextResponse.json(
        { error: 'Solo puede modificar solicitudes pendientes' },
        { status: 400 }
      );
    }

    // Users can update: fechaInicio, fechaFin, motivo, observaciones
    const { fechaInicio, fechaFin, motivo, observaciones } = body;

    // Validate date range if provided
    if (fechaInicio && fechaFin) {
      const fechaInicioDate = new Date(fechaInicio);
      const fechaFinDate = new Date(fechaFin);

      if (fechaFinDate <= fechaInicioDate) {
        return NextResponse.json(
          { error: 'La fecha de fin debe ser posterior a la fecha de inicio' },
          { status: 400 }
        );
      }

      // Check equipment availability for the new date range
      const conflictingSolicitudes = await db.solicitud.findFirst({
        where: {
          equipoId: solicitud.equipoId,
          id: { not: id }, // Exclude current solicitud
          estado: {
            in: [SolicitudStatus.PENDIENTE, SolicitudStatus.APROBADA, SolicitudStatus.ENTREGADO],
          },
          OR: [
            {
              AND: [
                { fechaInicio: { lte: fechaInicioDate } },
                { fechaFin: { gte: fechaInicioDate } },
              ],
            },
            {
              AND: [
                { fechaInicio: { lte: fechaFinDate } },
                { fechaFin: { gte: fechaFinDate } },
              ],
            },
            {
              AND: [
                { fechaInicio: { gte: fechaInicioDate } },
                { fechaFin: { lte: fechaFinDate } },
              ],
            },
          ],
        },
      });

      if (conflictingSolicitudes) {
        return NextResponse.json(
          { error: 'El equipo no está disponible para las fechas seleccionadas' },
          { status: 400 }
        );
      }
    }

    const updatedSolicitud = await db.solicitud.update({
      where: { id },
      data: {
        ...(fechaInicio && { fechaInicio: new Date(fechaInicio) }),
        ...(fechaFin && { fechaFin: new Date(fechaFin) }),
        ...(motivo && { motivo }),
        ...(observaciones !== undefined && { observaciones }),
      },
      include: {
        usuario: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
          },
        },
        equipo: {
          select: {
            id: true,
            codigo: true,
            nombre: true,
            categoria: true,
          },
        },
      },
    });

    return NextResponse.json(updatedSolicitud);
  } catch (error) {
    console.error('Error updating solicitud:', error);
    return NextResponse.json(
      { error: 'Error al actualizar la solicitud' },
      { status: 500 }
    );
  }
}
