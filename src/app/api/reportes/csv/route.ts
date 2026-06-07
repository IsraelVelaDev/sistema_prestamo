import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie, isAdmin, isDirector } from "@/lib/auth";

// GET /api/reportes/csv - Export monthly report as CSV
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
        { error: "No tiene permisos para exportar reportes." },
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
            nombre: true,
            apellido: true,
            email: true,
          },
        },
        equipo: {
          select: {
            codigo: true,
            nombre: true,
            categoria: true,
          },
        },
        devolucion: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });
    
    // Generate CSV content
    const csvHeaders = [
      "codigo_solicitud",
      "fecha_inicio",
      "fecha_fin",
      "usuario",
      "equipo",
      "categoria",
      "estado",
      "dias_prestamo",
    ];
    
    const csvRows = solicitudes.map((s) => {
      // Calculate loan duration
      let diasPrestamo = "";
      if (s.devolucion) {
        const dias = Math.ceil(
          (s.devolucion.fechaDevolucion.getTime() - s.fechaInicio.getTime()) / (1000 * 60 * 60 * 24)
        );
        diasPrestamo = dias.toString();
      }
      
      return [
        escapeCsvField(s.codigo),
        escapeCsvField(formatDate(s.fechaInicio)),
        escapeCsvField(s.fechaFin ? formatDate(s.fechaFin) : ""),
        escapeCsvField(`${s.usuario.nombre} ${s.usuario.apellido}`),
        escapeCsvField(`${s.equipo.codigo} - ${s.equipo.nombre}`),
        escapeCsvField(s.equipo.categoria),
        escapeCsvField(s.estado),
        escapeCsvField(diasPrestamo),
      ].join(",");
    });
    
    const csvContent = [csvHeaders.join(","), ...csvRows].join("\n");
    
    // Generate filename
    const monthName = getMonthName(month);
    const filename = `reporte_${year}_${month.toString().padStart(2, "0")}_${monthName.toLowerCase()}.csv`;
    
    // Return CSV with proper headers
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Error exporting CSV:", error);
    return NextResponse.json(
      { error: "Error al exportar el reporte CSV" },
      { status: 500 }
    );
  }
}

// Helper function to escape CSV fields
function escapeCsvField(field: string): string {
  if (!field) return "";
  
  // If field contains comma, newline, or quote, wrap in quotes and escape quotes
  if (field.includes(",") || field.includes("\n") || field.includes('"')) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  
  return field;
}

// Helper function to format date as YYYY-MM-DD
function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

// Helper function to get month name in Spanish
function getMonthName(month: number): string {
  const months = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];
  return months[month - 1] || "";
}
