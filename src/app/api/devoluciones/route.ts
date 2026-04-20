import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, canViewAllSolicitudes } from "@/lib/auth";
import { SolicitudStatus, EquipoStatus } from "@prisma/client";

// Valid equipment states for return
const VALID_EQUIPMENT_STATES = ["Bueno", "Regular", "Malo", "Dañado"];

// GET /api/devoluciones - List all returns
export async function GET(req: NextRequest) {
  try {
    const authResult = await getCurrentUser();
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { error: "No autorizado. Debe iniciar sesión." },
        { status: 401 }
      );
    }
    
    const session = authResult.user;
    
    // Admin and Director can see all returns
    // Regular users can only see their own returns
    const canViewAll = canViewAllSolicitudes(session);
    
    const devoluciones = await db.devolucion.findMany({
      where: canViewAll
        ? undefined
        : {
            solicitud: {
              usuarioId: session.id,
            },
          },
      include: {
        solicitud: {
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
        },
        equipo: {
          select: {
            id: true,
            codigo: true,
            nombre: true,
            categoria: true,
          },
        },
        recibidoPor: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
          },
        },
      },
      orderBy: {
        fechaDevolucion: "desc",
      },
    });
    
    return NextResponse.json({ devoluciones });
  } catch (error) {
    console.error("Error fetching devoluciones:", error);
    return NextResponse.json(
      { error: "Error al obtener las devoluciones" },
      { status: 500 }
    );
  }
}

// POST /api/devoluciones - Register a return
export async function POST(req: NextRequest) {
  try {
    const authResult = await getCurrentUser();
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { error: "No autorizado. Debe iniciar sesión." },
        { status: 401 }
      );
    }
    
    const session = authResult.user;
    
    // Only admins can register returns
    if (session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: "No tiene permisos para registrar devoluciones." },
        { status: 403 }
      );
    }
    
    const body = await req.json();
    const { solicitudId, estadoEquipo, observaciones } = body;
    
    // Validate required fields
    if (!solicitudId) {
      return NextResponse.json(
        { error: "El ID de la solicitud es requerido" },
        { status: 400 }
      );
    }
    
    if (!estadoEquipo) {
      return NextResponse.json(
        { error: "El estado del equipo es requerido" },
        { status: 400 }
      );
    }
    
    // Validate equipment state
    if (!VALID_EQUIPMENT_STATES.includes(estadoEquipo)) {
      return NextResponse.json(
        { error: `Estado de equipo inválido. Valores válidos: ${VALID_EQUIPMENT_STATES.join(", ")}` },
        { status: 400 }
      );
    }
    
    // Check if solicitud exists
    const solicitud = await db.solicitud.findUnique({
      where: { id: solicitudId },
      include: {
        devolucion: true,
      },
    });
    
    if (!solicitud) {
      return NextResponse.json(
        { error: "Solicitud no encontrada" },
        { status: 404 }
      );
    }
    
    // Check if solicitud is in ENTREGADO state
    if (solicitud.estado !== SolicitudStatus.ENTREGADO) {
      return NextResponse.json(
        { error: "La solicitud debe estar en estado ENTREGADO para poder registrar la devolución" },
        { status: 400 }
      );
    }
    
    // Check if already has a return
    if (solicitud.devolucion) {
      return NextResponse.json(
        { error: "Esta solicitud ya tiene una devolución registrada" },
        { status: 400 }
      );
    }
    
    // Create devolucion and update related records in a transaction
    const devolucion = await db.$transaction(async (tx) => {
      // Create the devolucion record
      const newDevolucion = await tx.devolucion.create({
        data: {
          fechaDevolucion: new Date(),
          estadoEquipo,
          observaciones: observaciones || null,
          solicitudId,
          equipoId: solicitud.equipoId,
          recibidoPorId: session.id,
        },
        include: {
          solicitud: {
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
          },
          equipo: {
            select: {
              id: true,
              codigo: true,
              nombre: true,
              categoria: true,
            },
          },
          recibidoPor: {
            select: {
              id: true,
              nombre: true,
              apellido: true,
              email: true,
            },
          },
        },
      });
      
      // Update solicitud estado to DEVUELTO and set fechaDevolucion
      await tx.solicitud.update({
        where: { id: solicitudId },
        data: {
          estado: SolicitudStatus.DEVUELTO,
          fechaDevolucion: new Date(),
        },
      });
      
      // Update equipo estado to DISPONIBLE
      await tx.equipo.update({
        where: { id: solicitud.equipoId },
        data: {
          estado: EquipoStatus.DISPONIBLE,
        },
      });
      
      return newDevolucion;
    });
    
    return NextResponse.json({ devolucion }, { status: 201 });
  } catch (error) {
    console.error("Error creating devolucion:", error);
    return NextResponse.json(
      { error: "Error al registrar la devolución" },
      { status: 500 }
    );
  }
}
