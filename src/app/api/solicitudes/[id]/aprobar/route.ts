import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { SolicitudStatus, EquipoStatus } from '@prisma/client';

// POST /api/solicitudes/[id]/aprobar - Approve a solicitud (Admin only)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin();
if (!authResult.success) return NextResponse.json({ error: authResult.error }, { status: authResult.statusCode ?? 401 });
const admin = authResult.user!;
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

    // Can only approve PENDIENTE solicitudes
    if (solicitud.estado !== SolicitudStatus.PENDIENTE) {
      return NextResponse.json(
        { error: `No se puede aprobar una solicitud con estado ${solicitud.estado}` },
        { status: 400 }
      );
    }

    // Update solicitud and equipment in a transaction
    const updatedSolicitud = await db.$transaction(async (tx) => {
      // Update solicitud
      const updated = await tx.solicitud.update({
        where: { id },
        data: {
          estado: SolicitudStatus.APROBADA,
          aprobadoPorId: admin.id,
          fechaAprobacion: new Date(),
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
          aprobadoPor: {
            select: {
              id: true,
              nombre: true,
              apellido: true,
              email: true,
            },
          },
        },
      });

      // Update equipment status to PRESTADO
      await tx.equipo.update({
        where: { id: solicitud.equipoId },
        data: {
          estado: EquipoStatus.PRESTADO,
        },
      });

      return updated;
    });

    return NextResponse.json(updatedSolicitud);
  } catch (error) {
    console.error('Error approving solicitud:', error);
    return NextResponse.json(
      { error: 'Error al aprobar la solicitud' },
      { status: 500 }
    );
  }
}
