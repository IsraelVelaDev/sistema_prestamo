import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie, isAdmin, isDirector } from "@/lib/auth";
import { SolicitudStatus } from "@prisma/client";

// GET /api/reportes/mensual - Generate monthly usage report
export async function GET(req: NextRequest) {
  try {
    const session = getSessionFromCookie(req);
    
    if (!session) {
      return NextResponse.json(
        { error: "No autorizado. Debe iniciar sesión." },
        { status: 401 }
      );
    }
    
    // Only Admin and Director can access reports
    if (!isAdmin(session) && !isDirector(session)) {
      return NextResponse.json(
        { error: "No tiene permisos para ver reportes." },
        { status: 403 }
      );
    }
    
    // Get query params
    const { searchParams } = new URL(req.url);
    const yearParam = searchParams.get("year");
    const monthParam = searchParams.get("month");
    
    // Validate and parse year and month
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1; // 1-indexed
    
    const year = yearParam ? parseInt(yearParam, 10) : currentYear;
    const month = monthParam ? parseInt(monthParam, 10) : currentMonth;
    
    if (isNaN(year) || year < 2000 || year > currentYear + 1) {
      return NextResponse.json(
        { error: "Año inválido" },
        { status: 400 }
      );
    }
    
    if (isNaN(month) || month < 1 || month > 12) {
      return NextResponse.json(
        { error: "Mes inválido. Use un valor entre 1 y 12" },
        { status: 400 }
      );
    }
    
    // Calculate date range for the month
    const startDate = new Date(year, month - 1, 1); // month is 0-indexed in Date
    const endDate = new Date(year, month, 0, 23, 59, 59, 999); // Last day of month
    
    // Fetch all solicitudes for the month
    const solicitudes = await db.solicitud.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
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
        devolucion: true,
      },
    });
    
    // Calculate total solicitudes
    const totalSolicitudes = solicitudes.length;
    
    // Calculate by estado breakdown
    const byEstado: Record<string, number> = {};
    Object.values(SolicitudStatus).forEach((estado) => {
      byEstado[estado] = 0;
    });
    solicitudes.forEach((s) => {
      byEstado[s.estado]++;
    });
    
    // Calculate by categoria breakdown
    const byCategoria: Record<string, number> = {};
    solicitudes.forEach((s) => {
      const categoria = s.equipo.categoria;
      byCategoria[categoria] = (byCategoria[categoria] || 0) + 1;
    });
    
    // Calculate top usuarios (by number of solicitudes)
    const usuarioCount: Record<string, { count: number; nombre: string; email: string }> = {};
    solicitudes.forEach((s) => {
      if (!usuarioCount[s.usuarioId]) {
        usuarioCount[s.usuarioId] = {
          count: 0,
          nombre: `${s.usuario.nombre} ${s.usuario.apellido}`,
          email: s.usuario.email,
        };
      }
      usuarioCount[s.usuarioId].count++;
    });
    
    const topUsuarios = Object.entries(usuarioCount)
      .map(([id, data]) => ({
        id,
        nombre: data.nombre,
        email: data.email,
        totalSolicitudes: data.count,
      }))
      .sort((a, b) => b.totalSolicitudes - a.totalSolicitudes)
      .slice(0, 10);
    
    // Calculate top equipos (by number of solicitudes)
    const equipoCount: Record<string, { count: number; codigo: string; nombre: string; categoria: string }> = {};
    solicitudes.forEach((s) => {
      if (!equipoCount[s.equipoId]) {
        equipoCount[s.equipoId] = {
          count: 0,
          codigo: s.equipo.codigo,
          nombre: s.equipo.nombre,
          categoria: s.equipo.categoria,
        };
      }
      equipoCount[s.equipoId].count++;
    });
    
    const topEquipos = Object.entries(equipoCount)
      .map(([id, data]) => ({
        id,
        codigo: data.codigo,
        nombre: data.nombre,
        categoria: data.categoria,
        totalSolicitudes: data.count,
      }))
      .sort((a, b) => b.totalSolicitudes - a.totalSolicitudes)
      .slice(0, 10);
    
    // Calculate average loan duration (for completed loans with devolucion)
    const completedSolicitudes = solicitudes.filter(
      (s) => s.estado === SolicitudStatus.DEVUELTO && s.devolucion
    );
    
    let totalDiasPrestamo = 0;
    completedSolicitudes.forEach((s) => {
      if (s.devolucion) {
        const dias = Math.ceil(
          (s.devolucion.fechaDevolucion.getTime() - s.fechaInicio.getTime()) / (1000 * 60 * 60 * 24)
        );
        totalDiasPrestamo += dias;
      }
    });
    
    const averageLoanDuration = completedSolicitudes.length > 0
      ? Math.round(totalDiasPrestamo / completedSolicitudes.length)
      : 0;
    
    // Build response
    const reporte = {
      periodo: {
        year,
        month,
        monthName: getMonthName(month),
        fechaInicio: startDate.toISOString(),
        fechaFin: endDate.toISOString(),
      },
      resumen: {
        totalSolicitudes,
        solicitudesCompletadas: completedSolicitudes.length,
        promedioDiasPrestamo: averageLoanDuration,
      },
      porEstado: Object.entries(byEstado).map(([estado, count]) => ({
        estado,
        count,
      })),
      porCategoria: Object.entries(byCategoria).map(([categoria, count]) => ({
        categoria,
        count,
      })),
      topUsuarios,
      topEquipos,
    };
    
    return NextResponse.json({ reporte });
  } catch (error) {
    console.error("Error generating monthly report:", error);
    return NextResponse.json(
      { error: "Error al generar el reporte mensual" },
      { status: 500 }
    );
  }
}

// Helper function to get month name in Spanish
function getMonthName(month: number): string {
  const months = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];
  return months[month - 1] || "";
}
