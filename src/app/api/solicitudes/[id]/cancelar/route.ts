import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser, isAdmin } from '@/lib/auth';
import { SolicitudStatus, EquipoStatus } from '@prisma/client';

// POST /api/solicitudes/[id]/cancelar - Cancel a solicitud
export async function POST(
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
        equipo: true,
      },
    });

    if (!solicitud) {
      return NextResponse.json(
        { error: 'Solicitud no encontrada' },
        { status: 404 }
      );
    }

    // Check authorization: user can cancel their own, admin can cancel any
    if (!isAdmin(user) && solicitud.usuarioId !== user.id) {
      return NextResponse.json(
        { error: 'No tiene permisos para cancelar esta solicitud' },
        { status: 403 }
      );
    }

    // Regular users can only cancel PENDIENTE solicitudes
    // Admins can cancel PENDIENTE or APROBADA solicitudes
    const allowedStatuses = isAdmin(user)
      ? [SolicitudStatus.PENDIENTE, SolicitudStatus.APROBADA]
      : [SolicitudStatus.PENDIENTE];

    if (!allowedStatuses.includes(solicitud.estado)) {
      return NextResponse.json(
        { error: `No se puede cancelar una solicitud con estado ${solicitud.estado}` },
        { status: 400 }
      );
    }

    // Update solicitud and potentially equipment in a transaction
    const updatedSolicitud = await db.$transaction(async (tx) => {
      const updated = await tx.solicitud.update({
        where: { id },
        data: {
          estado: SolicitudStatus.CANCELADA,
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

      // If the solicitud was APROBADA, set equipment back to DISPONIBLE
      if (solicitud.estado === SolicitudStatus.APROBADA) {
        await tx.equipo.update({
          where: { id: solicitud.equipoId },
          data: {
            estado: EquipoStatus.DISPONIBLE,
          },
        });
      }

      return updated;
    });

    return NextResponse.json(updatedSolicitud);
  } catch (error) {
    console.error('Error canceling solicitud:', error);
    return NextResponse.json(
      { error: 'Error al cancelar la solicitud' },
      { status: 500 }
    );
  }
}
