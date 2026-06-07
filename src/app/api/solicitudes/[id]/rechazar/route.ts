import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { SolicitudStatus } from '@prisma/client';

// POST /api/solicitudes/[id]/rechazar - Reject a solicitud (Admin only)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userOrError = await requireAdmin();

  if (userOrError instanceof Response) {
    return userOrError;
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const { motivoRechazo } = body;

    // motivoRechazo is required
    if (!motivoRechazo || typeof motivoRechazo !== 'string' || motivoRechazo.trim() === '') {
      return NextResponse.json(
        { error: 'El motivo de rechazo es requerido' },
        { status: 400 }
      );
    }

    const solicitud = await db.solicitud.findUnique({
      where: { id },
    });

    if (!solicitud) {
      return NextResponse.json(
        { error: 'Solicitud no encontrada' },
        { status: 404 }
      );
    }

    // Can only reject PENDIENTE solicitudes
    if (solicitud.estado !== SolicitudStatus.PENDIENTE) {
      return NextResponse.json(
        { error: `No se puede rechazar una solicitud con estado ${solicitud.estado}` },
        { status: 400 }
      );
    }

    const updatedSolicitud = await db.solicitud.update({
      where: { id },
      data: {
        estado: SolicitudStatus.RECHAZADA,
        motivoRechazo: motivoRechazo.trim(),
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
    console.error('Error rejecting solicitud:', error);
    return NextResponse.json(
      { error: 'Error al rechazar la solicitud' },
      { status: 500 }
    );
  }
}
