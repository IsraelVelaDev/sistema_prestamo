import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser, canViewAllSolicitudes } from '@/lib/auth';
import { SolicitudStatus } from '@prisma/client';

// GET /api/solicitudes - List solicitudes
export async function GET(request: NextRequest) {
  const authResult = await getCurrentUser();

  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const user = authResult.user;
  const { searchParams } = new URL(request.url);

  // Build filter conditions
  const where: Record<string, unknown> = {};

  // Regular users can only see their own solicitudes
  if (!canViewAllSolicitudes(user)) {
    where.usuarioId = user.id;
  } else {
    // Admin and Director can filter by usuarioId
    const usuarioId = searchParams.get('usuarioId');
    if (usuarioId) {
      where.usuarioId = usuarioId;
    }
  }

  // Filter by estado
  const estado = searchParams.get('estado');
  if (estado && Object.values(SolicitudStatus).includes(estado as SolicitudStatus)) {
    where.estado = estado;
  }

  // Filter by equipoId
  const equipoId = searchParams.get('equipoId');
  if (equipoId) {
    where.equipoId = equipoId;
  }

  // Filter by date range
  const fechaInicioFrom = searchParams.get('fechaInicioFrom');
  const fechaInicioTo = searchParams.get('fechaInicioTo');
  const fechaFinFrom = searchParams.get('fechaFinFrom');
  const fechaFinTo = searchParams.get('fechaFinTo');

  if (fechaInicioFrom || fechaInicioTo) {
    where.fechaInicio = {
      ...(fechaInicioFrom && { gte: new Date(fechaInicioFrom) }),
      ...(fechaInicioTo && { lte: new Date(fechaInicioTo) }),
    };
  }

  if (fechaFinFrom || fechaFinTo) {
    where.fechaFin = {
      ...(fechaFinFrom && { gte: new Date(fechaFinFrom) }),
      ...(fechaFinTo && { lte: new Date(fechaFinTo) }),
    };
  }

  try {
    const solicitudes = await db.solicitud.findMany({
      where,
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
            categoria: true,
            marca: true,
            modelo: true,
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
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      data: solicitudes,
    });
  } catch (error) {
    console.error('Error fetching solicitudes:', error);
    return NextResponse.json(
      { error: 'Error al obtener las solicitudes' },
      { status: 500 }
    );
  }
}

// POST /api/solicitudes - Create new solicitud
export async function POST(request: NextRequest) {
  const authResult = await getCurrentUser();

  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const user = authResult.user;

  try {
    const body = await request.json();
    const { equipoId, fechaInicio, fechaFin, motivo, observaciones } = body;

    // Validate required fields
    if (!equipoId || !fechaInicio || !fechaFin || !motivo) {
      return NextResponse.json(
        { error: 'Faltan campos requeridos: equipoId, fechaInicio, fechaFin, motivo' },
        { status: 400 }
      );
    }

    const fechaInicioDate = new Date(fechaInicio);
    const fechaFinDate = new Date(fechaFin);

    // Validate fechaFin is not before fechaInicio (same day is allowed)
    if (fechaFinDate < fechaInicioDate) {
      return NextResponse.json(
        { error: 'La fecha de fin no puede ser anterior a la fecha de inicio' },
        { status: 400 }
      );
    }

    // If same day, adjust end time to end of day
    let adjustedFechaFin = fechaFinDate;
    if (fechaInicioDate.getTime() === fechaFinDate.getTime()) {
      adjustedFechaFin = new Date(fechaFinDate);
      adjustedFechaFin.setHours(23, 59, 59, 999);
    }

    // Check if equipment exists and is active
    const equipo = await db.equipo.findUnique({
      where: { id: equipoId },
    });

    if (!equipo) {
      return NextResponse.json(
        { error: 'El equipo no existe' },
        { status: 404 }
      );
    }

    if (!equipo.activo) {
      return NextResponse.json(
        { error: 'El equipo no está disponible' },
        { status: 400 }
      );
    }

    // Reiteration Control: Check active loans count (max 2)
    const activeSolicitudes = await db.solicitud.count({
      where: {
        usuarioId: user.id,
        estado: {
          in: [SolicitudStatus.PENDIENTE, SolicitudStatus.APROBADA, SolicitudStatus.ENTREGADO],
        },
      },
    });

    if (activeSolicitudes >= 2) {
      return NextResponse.json(
        { error: 'No puede tener más de 2 préstamos activos. Complete o cancele sus solicitudes pendientes.' },
        { status: 400 }
      );
    }

    // Check equipment availability for the requested date range
    const conflictingSolicitudes = await db.solicitud.findFirst({
      where: {
        equipoId,
        estado: {
          in: [SolicitudStatus.PENDIENTE, SolicitudStatus.APROBADA, SolicitudStatus.ENTREGADO],
        },
        OR: [
          // Requested start date falls within an existing loan
          {
            AND: [
              { fechaInicio: { lte: fechaInicioDate } },
              { fechaFin: { gt: fechaInicioDate } },
            ],
          },
          // Requested end date falls within an existing loan
          {
            AND: [
              { fechaInicio: { lt: adjustedFechaFin } },
              { fechaFin: { gte: adjustedFechaFin } },
            ],
          },
          // Existing loan falls within requested date range
          {
            AND: [
              { fechaInicio: { gte: fechaInicioDate } },
              { fechaFin: { lte: adjustedFechaFin } },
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

    // Generate unique codigo: SOL-YYYYMMDD-XXXX
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    
    // Find the last solicitud code for today
    const lastSolicitud = await db.solicitud.findFirst({
      where: {
        codigo: {
          startsWith: `SOL-${dateStr}-`,
        },
      },
      orderBy: {
        codigo: 'desc',
      },
    });

    let sequenceNumber = 1;
    if (lastSolicitud) {
      const lastCode = lastSolicitud.codigo.split('-')[2];
      sequenceNumber = parseInt(lastCode, 10) + 1;
    }

    const codigo = `SOL-${dateStr}-${sequenceNumber.toString().padStart(4, '0')}`;

    // Create the solicitud
    const solicitud = await db.solicitud.create({
      data: {
        codigo,
        fechaInicio: fechaInicioDate,
        fechaFin: fechaFinDate,
        motivo,
        observaciones,
        usuarioId: user.id,
        equipoId,
        estado: SolicitudStatus.PENDIENTE,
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

    return NextResponse.json({
      success: true,
      data: solicitud,
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating solicitud:', error);
    return NextResponse.json(
      { error: 'Error al crear la solicitud' },
      { status: 500 }
    );
  }
}
