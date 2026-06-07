import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { SolicitudStatus } from '@prisma/client';

// POST /api/solicitudes/[id]/entregar - Mark solicitud as delivered (Admin only)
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
    const solicitud = await db.solicitud.findUnique({
      where: { id },
    });

    if (!solicitud) {
      return NextResponse.json(
        { error: 'Solicitud no encontrada' },
        { status: 404 }
      );
    }

    // Can only deliver APROBADA solicitudes
    if (solicitud.estado !== SolicitudStatus.APROBADA) {
      return NextResponse.json(
        { error: `No se puede entregar una solicitud con estado ${solicitud.estado}` },
        { status: 400 }
      );
    }

    const updatedSolicitud = await db.solicitud.update({
      where: { id },
      data: {
        estado: SolicitudStatus.ENTREGADO,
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
    console.error('Error delivering solicitud:', error);
    return NextResponse.json(
      { error: 'Error al entregar la solicitud' },
      { status: 500 }
    );
  }
}
