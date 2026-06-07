import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/equipos/disponibilidad - Verificar disponibilidad de equipo para un rango de fechas
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const equipoId = searchParams.get('equipoId');
    const fechaInicio = searchParams.get('fechaInicio');
    const fechaFin = searchParams.get('fechaFin');

    // Validar parámetros requeridos
    if (!equipoId || !fechaInicio || !fechaFin) {
      return NextResponse.json(
        {
          success: false,
          error: 'Los parámetros equipoId, fechaInicio y fechaFin son obligatorios.',
        },
        { status: 400 }
      );
    }

    // Validar formato de fechas
    const fechaInicioDate = new Date(fechaInicio);
    const fechaFinDate = new Date(fechaFin);

    if (isNaN(fechaInicioDate.getTime()) || isNaN(fechaFinDate.getTime())) {
      return NextResponse.json(
        {
          success: false,
          error: 'Formato de fecha no válido. Use ISO 8601 (ej: 2024-01-15T10:00:00Z).',
        },
        { status: 400 }
      );
    }

    // Validar que la fecha de inicio sea menor o igual que la de fin
    if (fechaInicioDate > fechaFinDate) {
      return NextResponse.json(
        {
          success: false,
          error: 'La fecha de inicio no puede ser posterior a la fecha de fin.',
        },
        { status: 400 }
      );
    }

    // If same day, adjust end time to end of day for the check
    let adjustedFechaFin = fechaFinDate;
    if (fechaInicioDate.getTime() === fechaFinDate.getTime()) {
      adjustedFechaFin = new Date(fechaFinDate);
      adjustedFechaFin.setHours(23, 59, 59, 999);
    }

    // Verificar que el equipo existe y está activo
    const equipo = await db.equipo.findFirst({
      where: {
        id: equipoId,
        activo: true,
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

    // Verificar si el equipo está en mantenimiento o dado de baja
    if (equipo.estado === 'MANTENIMIENTO') {
      return NextResponse.json({
        success: true,
        data: {
          available: false,
          reason: 'El equipo se encuentra en mantenimiento.',
          conflicts: [],
        },
      });
    }

    if (equipo.estado === 'BAJA') {
      return NextResponse.json({
        success: true,
        data: {
          available: false,
          reason: 'El equipo ha sido dado de baja.',
          conflicts: [],
        },
      });
    }

    // Buscar solicitudes que se superpongan con el rango de fechas
    // Una solicitud se superpone si:
    // - La fecha de inicio de la solicitud es menor que la fecha de fin del rango
    // - Y la fecha de fin de la solicitud es mayor que la fecha de inicio del rango
    const solicitudesConflictivas = await db.solicitud.findMany({
      where: {
        equipoId,
        estado: {
          in: ['PENDIENTE', 'APROBADA', 'ENTREGADO'],
        },
        OR: [
          {
            AND: [
              { fechaInicio: { lt: adjustedFechaFin } },
              { fechaFin: { gt: fechaInicioDate } },
            ],
          },
        ],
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
      },
      orderBy: {
        fechaInicio: 'asc',
      },
    });

    const available = solicitudesConflictivas.length === 0;

    // Formatear conflictos para la respuesta
    const conflicts = solicitudesConflictivas.map((solicitud) => ({
      id: solicitud.id,
      codigo: solicitud.codigo,
      fechaInicio: solicitud.fechaInicio,
      fechaFin: solicitud.fechaFin,
      estado: solicitud.estado,
      usuario: solicitud.usuario,
    }));

    return NextResponse.json({
      success: true,
      data: {
        available,
        equipo: {
          id: equipo.id,
          codigo: equipo.codigo,
          nombre: equipo.nombre,
          estado: equipo.estado,
        },
        conflicts,
        conflictCount: conflicts.length,
      },
    });
  } catch (error) {
    console.error('Error al verificar disponibilidad:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Error al verificar la disponibilidad del equipo.',
      },
      { status: 500 }
    );
  }
}
