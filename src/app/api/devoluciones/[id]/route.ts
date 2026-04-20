import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, canViewAllSolicitudes } from "@/lib/auth";

// GET /api/devoluciones/[id] - Get return details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await getCurrentUser();
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { error: "No autorizado. Debe iniciar sesión." },
        { status: 401 }
      );
    }
    
    const session = authResult.user;
    const { id } = await params;
    
    const devolucion = await db.devolucion.findUnique({
      where: { id },
      include: {
        solicitud: {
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
                ubicacion: true,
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
            estado: true,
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
    
    if (!devolucion) {
      return NextResponse.json(
        { error: "Devolución no encontrada" },
        { status: 404 }
      );
    }
    
    // Check if user has access to this return
    const canViewAll = canViewAllSolicitudes(session);
    if (!canViewAll && devolucion.solicitud.usuarioId !== session.id) {
      return NextResponse.json(
        { error: "No tiene permisos para ver esta devolución" },
        { status: 403 }
      );
    }
    
    // Calculate loan duration in days
    const fechaInicio = devolucion.solicitud.fechaInicio;
    const fechaDevolucion = devolucion.fechaDevolucion;
    const diasPrestamo = Math.ceil(
      (fechaDevolucion.getTime() - fechaInicio.getTime()) / (1000 * 60 * 60 * 24)
    );
    
    return NextResponse.json({
      devolucion: {
        ...devolucion,
        diasPrestamo,
      },
    });
  } catch (error) {
    console.error("Error fetching devolucion:", error);
    return NextResponse.json(
      { error: "Error al obtener la devolución" },
      { status: 500 }
    );
  }
}
