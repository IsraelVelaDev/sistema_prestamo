import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/equipos/categorias - Obtener lista de categorías distintas
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeCount = searchParams.get('includeCount') === 'true';

    // Obtener categorías distintas de equipos activos
    const categoriasRaw = await db.equipo.findMany({
      where: {
        activo: true,
      },
      select: {
        categoria: true,
      },
      distinct: ['categoria'],
      orderBy: {
        categoria: 'asc',
      },
    });

    // Si se solicita incluir el conteo de equipos por categoría
    if (includeCount) {
      const categoriasConConteo = await Promise.all(
        categoriasRaw.map(async (item) => {
          const count = await db.equipo.count({
            where: {
              activo: true,
              categoria: item.categoria,
            },
          });

          return {
            nombre: item.categoria,
            cantidadEquipos: count,
          };
        })
      );

      return NextResponse.json({
        success: true,
        data: categoriasConConteo,
        total: categoriasConConteo.length,
      });
    }

    // Retornar solo los nombres de las categorías
    const categorias = categoriasRaw.map((item) => item.categoria);

    return NextResponse.json({
      success: true,
      data: categorias,
      total: categorias.length,
    });
  } catch (error) {
    console.error('Error al obtener categorías:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Error al obtener la lista de categorías.',
      },
      { status: 500 }
    );
  }
}
