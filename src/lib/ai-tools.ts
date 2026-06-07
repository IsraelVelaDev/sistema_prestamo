/**
 * AI Tools - Safe database query tools for the AI Assistant
 * These tools allow the AI to query the database when it needs more information
 */

import { db } from '@/lib/db';
import { SolicitudStatus, EquipoStatus, UserRole } from '@prisma/client';

// Context for tool execution (includes current user info)
export interface ToolExecutionContext {
  userId: string;
  userRole: string;
  userEmail: string;
  userName: string;
}

// Tool definitions that the AI can use
export const aiTools = [
  // ===== LOAN CREATION TOOLS (for users) =====
  {
    type: 'function' as const,
    function: {
      name: 'buscar_equipos_disponibles',
      description: 'Busca equipos disponibles por nombre, categoría o tipo de uso. Úsalo cuando el usuario pregunte qué equipos necesita o qué hay disponible.',
      parameters: {
        type: 'object' as const,
        properties: {
          tipo_uso: {
            type: 'string' as const,
            enum: ['presentacion', 'grabacion_video', 'grabacion_audio', 'fotografia', 'podcast', 'streaming', 'computo'],
            description: 'Tipo de uso para recomendar equipos apropiados',
          },
          categoria: {
            type: 'string' as const,
            description: 'Categoría específica: Proyector, Pantalla, Cámara, Micrófono, Trípode, Computadora, etc.',
          },
          busqueda_general: {
            type: 'string' as const,
            description: 'Texto libre para buscar en nombre, descripción, marca o modelo del equipo (ej. "4k", "inalámbrico", "sony")',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'crear_solicitud_prestamo',
      description: 'Crea una o múltiples solicitudes de préstamo para el usuario actual. Úsalo cuando el usuario confirme que quiere solicitar equipos específicos.',
      parameters: {
        type: 'object' as const,
        properties: {
          equipos: {
            type: 'array' as const,
            items: {
              type: 'object' as const,
              properties: {
                equipo_id: {
                  type: 'string' as const,
                  description: 'ID del equipo a solicitar',
                },
                equipo_codigo: {
                  type: 'string' as const,
                  description: 'Código del equipo (alternativa al ID)',
                },
              },
            },
            description: 'Lista de equipos a solicitar (máximo 8 por usuario)',
          },
          fecha_inicio: {
            type: 'string' as const,
            description: 'Fecha de inicio del préstamo en formato YYYY-MM-DD',
          },
          fecha_fin: {
            type: 'string' as const,
            description: 'Fecha de devolución del préstamo en formato YYYY-MM-DD',
          },
          motivo: {
            type: 'string' as const,
            description: 'Motivo o descripción del uso del equipo',
          },
        },
        required: ['equipos', 'fecha_inicio', 'fecha_fin', 'motivo'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'verificar_disponibilidad',
      description: 'Verifica si equipos específicos están disponibles para un rango de fechas.',
      parameters: {
        type: 'object' as const,
        properties: {
          equipos_ids: {
            type: 'array' as const,
            items: { type: 'string' },
            description: 'Lista de IDs de equipos a verificar',
          },
          fecha_inicio: {
            type: 'string' as const,
            description: 'Fecha de inicio en formato YYYY-MM-DD',
          },
          fecha_fin: {
            type: 'string' as const,
            description: 'Fecha de fin en formato YYYY-MM-DD',
          },
        },
        required: ['equipos_ids'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'mis_prestamos_activos',
      description: 'Obtiene los préstamos activos del usuario actual.',
      parameters: {
        type: 'object' as const,
        properties: {},
        required: [],
      },
    },
  },
  // ===== QUERY TOOLS (for admins and general queries) =====
  {
    type: 'function' as const,
    function: {
      name: 'query_total_usuarios',
      description: 'Obtiene el número total de usuarios en el sistema, incluyendo activos e inactivos, por rol.',
      parameters: {
        type: 'object' as const,
        properties: {},
        required: [],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'query_prestamos_por_fecha',
      description: 'Analiza los préstamos agrupados por fecha, mes o día de la semana para encontrar patrones.',
      parameters: {
        type: 'object' as const,
        properties: {
          agrupar_por: {
            type: 'string' as const,
            enum: ['dia_semana', 'mes', 'hora'],
            description: 'Cómo agrupar los datos: dia_semana, mes, o hora',
          },
          limite_dias: {
            type: 'number' as const,
            description: 'Número de días hacia atrás para analizar (default: 90)',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'query_equipos_mas_prestados',
      description: 'Obtiene los equipos más solicitados/prestados en el sistema.',
      parameters: {
        type: 'object' as const,
        properties: {
          limite: {
            type: 'number' as const,
            description: 'Número máximo de equipos a retornar (default: 10)',
          },
          categoria: {
            type: 'string' as const,
            description: 'Filtrar por categoría específica (opcional)',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'query_usuarios_mas_activos',
      description: 'Obtiene los usuarios con más préstamos activos o históricos.',
      parameters: {
        type: 'object' as const,
        properties: {
          tipo: {
            type: 'string' as const,
            enum: ['activos', 'historicos'],
            description: 'activos = préstamos actuales, historicos = todos los tiempos',
          },
          limite: {
            type: 'number' as const,
            description: 'Número máximo de usuarios (default: 10)',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'query_estadisticas_generales',
      description: 'Obtiene estadísticas generales del sistema: totales, promedios, etc.',
      parameters: {
        type: 'object' as const,
        properties: {},
        required: [],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'query_equipos_por_categoria',
      description: 'Obtiene detalles de equipos agrupados por categoría con sus especificaciones.',
      parameters: {
        type: 'object' as const,
        properties: {
          incluir_prestados: {
            type: 'boolean' as const,
            description: 'Incluir equipos actualmente prestados (default: true)',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'query_historial_usuario',
      description: 'Obtiene el historial de préstamos de un usuario específico.',
      parameters: {
        type: 'object' as const,
        properties: {
          email: {
            type: 'string' as const,
            description: 'Email del usuario a buscar',
          },
          limite: {
            type: 'number' as const,
            description: 'Número máximo de registros (default: 20)',
          },
        },
        required: ['email'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'query_prestamos_por_categoria',
      description: 'Analiza qué categorías de equipos son más solicitadas.',
      parameters: {
        type: 'object' as const,
        properties: {
          periodo_dias: {
            type: 'number' as const,
            description: 'Período en días para analizar (default: 30)',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'query_duracion_prestamos',
      description: 'Analiza la duración típica de los préstamos en días.',
      parameters: {
        type: 'object' as const,
        properties: {
          por_categoria: {
            type: 'boolean' as const,
            description: 'Agrupar por categoría de equipo (default: false)',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'query_tasa_aprobacion',
      description: 'Calcula la tasa de aprobación de solicitudes.',
      parameters: {
        type: 'object' as const,
        properties: {
          periodo_dias: {
            type: 'number' as const,
            description: 'Período en días para analizar (default: 30)',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'query_devoluciones_atrasadas',
      description: 'Obtiene la lista de préstamos con devolución atrasada. Úsalo cuando pregunten por devoluciones atrasadas, retrasos, o préstamos vencidos.',
      parameters: {
        type: 'object' as const,
        properties: {
          limite: {
            type: 'number' as const,
            description: 'Número máximo de registros a retornar (default: 20)',
          },
        },
        required: [],
      },
    },
  },
];

// Tool execution functions
export async function executeToolCall(
  toolName: string, 
  args: Record<string, unknown>,
  context?: ToolExecutionContext
): Promise<string> {
  try {
    console.log(`[Tool] Executing ${toolName} with args:`, JSON.stringify(args));
    
    switch (toolName) {
      // ===== LOAN CREATION TOOLS =====
      case 'buscar_equipos_disponibles': {
        const result = await buscarEquiposDisponibles(
          args.tipo_uso as string | undefined,
          args.categoria as string | undefined,
          args.busqueda_general as string | undefined
        );
        console.log(`[Tool] ${toolName} completed successfully`);
        return result;
      }
      
      case 'crear_solicitud_prestamo': {
        if (!context) {
          return JSON.stringify({ error: 'Usuario no autenticado para crear préstamo' });
        }
        
        let equipos = args.equipos as any;
        if (typeof equipos === 'string') {
          try {
            equipos = JSON.parse(equipos);
          } catch (e) {
            // Si falla el parseo, intentar interpretar como un solo código
            equipos = [{ equipo_codigo: equipos }];
          }
        }
        
        if (!Array.isArray(equipos)) {
          return JSON.stringify({ error: 'El parámetro equipos debe ser un arreglo' });
        }
        
        const result = await crearSolicitudPrestamo(
          context,
          equipos,
          args.fecha_inicio as string | undefined,
          args.fecha_fin as string | undefined,
          args.motivo as string | undefined
        );
        console.log(`[Tool] ${toolName} completed`);
        return result;
      }
      
      case 'verificar_disponibilidad': {
        const result = await verificarDisponibilidad(
          args.equipos_ids as string[],
          args.fecha_inicio as string | undefined,
          args.fecha_fin as string | undefined
        );
        console.log(`[Tool] ${toolName} completed`);
        return result;
      }
      
      case 'mis_prestamos_activos': {
        if (!context) {
          return JSON.stringify({ error: 'Usuario no autenticado' });
        }
        const result = await misPrestamosActivos(context.userId);
        console.log(`[Tool] ${toolName} completed`);
        return result;
      }
      
      // ===== QUERY TOOLS =====
      case 'query_total_usuarios':
        return await queryTotalUsuarios();
      
      case 'query_prestamos_por_fecha':
        return await queryPrestamosPorFecha(
          args.agrupar_por as string | undefined,
          args.limite_dias as number | undefined
        );
      
      case 'query_equipos_mas_prestados':
        return await queryEquiposMasPrestados(
          args.limite as number | undefined,
          args.categoria as string | undefined
        );
      
      case 'query_usuarios_mas_activos':
        return await queryUsuariosMasActivos(
          args.tipo as string | undefined,
          args.limite as number | undefined
        );
      
      case 'query_estadisticas_generales':
        return await queryEstadisticasGenerales();
      
      case 'query_equipos_por_categoria':
        return await queryEquiposPorCategoria(
          args.incluir_prestados as boolean | undefined
        );
      
      case 'query_historial_usuario':
        return await queryHistorialUsuario(
          args.email as string,
          args.limite as number | undefined
        );
      
      case 'query_prestamos_por_categoria':
        return await queryPrestamosPorCategoria(
          args.periodo_dias as number | undefined
        );
      
      case 'query_duracion_prestamos':
        return await queryDuracionPrestamos(
          args.por_categoria as boolean | undefined
        );
      
      case 'query_tasa_aprobacion':
        return await queryTasaAprobacion(
          args.periodo_dias as number | undefined
        );
      
      case 'query_devoluciones_atrasadas':
        return await queryDevolucionesAtrasadas(
          args.limite as number | undefined
        );
      
      default:
        return JSON.stringify({ error: `Herramienta desconocida: ${toolName}` });
    }
  } catch (error) {
    console.error(`Error executing tool ${toolName}:`, error);
    return JSON.stringify({ error: `Error al ejecutar consulta: ${error instanceof Error ? error.message : 'Error desconocido'}` });
  }
}

// ============================================
// Tool Implementation Functions
// ============================================

async function queryTotalUsuarios(): Promise<string> {
  const [total, porRol, activos, inactivos] = await Promise.all([
    db.usuario.count(),
    db.usuario.groupBy({
      by: ['role'],
      _count: { id: true },
    }),
    db.usuario.count({ where: { activo: true } }),
    db.usuario.count({ where: { activo: false } }),
  ]);

  return JSON.stringify({
    total,
    activos,
    inactivos,
    por_rol: porRol.reduce((acc, r) => {
      acc[r.role] = r._count.id;
      return acc;
    }, {} as Record<string, number>),
  });
}

async function queryPrestamosPorFecha(agruparPor?: string, limiteDias?: number): Promise<string> {
  const dias = limiteDias || 90;
  const fechaInicio = new Date();
  fechaInicio.setDate(fechaInicio.getDate() - dias);

  const solicitudes = await db.solicitud.findMany({
    where: {
      createdAt: { gte: fechaInicio },
      estado: { not: SolicitudStatus.RECHAZADA },
    },
    select: {
      createdAt: true,
      estado: true,
      equipo: { select: { categoria: true } },
    },
  });

  let resultado: Record<string, number> = {};

  if (agruparPor === 'dia_semana') {
    const diasSemana = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    resultado = solicitudes.reduce((acc, s) => {
      const dia = diasSemana[new Date(s.createdAt).getDay()];
      acc[dia] = (acc[dia] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  } else if (agruparPor === 'mes') {
    const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    resultado = solicitudes.reduce((acc, s) => {
      const fecha = new Date(s.createdAt);
      const clave = `${meses[fecha.getMonth()]} ${fecha.getFullYear()}`;
      acc[clave] = (acc[clave] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  } else if (agruparPor === 'hora') {
    resultado = solicitudes.reduce((acc, s) => {
      const hora = new Date(s.createdAt).getHours();
      const rango = `${hora}:00-${hora + 1}:00`;
      acc[rango] = (acc[rango] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  } else {
    // Default: by day
    resultado = solicitudes.reduce((acc, s) => {
      const dia = new Date(s.createdAt).toISOString().split('T')[0];
      acc[dia] = (acc[dia] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }

  return JSON.stringify({
    total_solicitudes: solicitudes.length,
    periodo_dias: dias,
    agrupado_por: agruparPor || 'dia',
    datos: resultado,
  });
}

async function queryEquiposMasPrestados(limite?: number, categoria?: string): Promise<string> {
  const limit = limite || 10;
  
  const whereClause = categoria ? { categoria } : {};
  
  const equipos = await db.equipo.findMany({
    where: { activo: true, ...whereClause },
    select: {
      codigo: true,
      nombre: true,
      categoria: true,
      marca: true,
      modelo: true,
      _count: {
        select: {
          solicitudes: {
            where: { estado: { not: SolicitudStatus.RECHAZADA } },
          },
        },
      },
    },
    orderBy: {
      solicitudes: { _count: 'desc' },
    },
    take: limit,
  });

  return JSON.stringify({
    equipos: equipos.map(e => ({
      codigo: e.codigo,
      nombre: e.nombre,
      categoria: e.categoria,
      marca: e.marca,
      modelo: e.modelo,
      total_prestamos: e._count.solicitudes,
    })),
  });
}

async function queryUsuariosMasActivos(tipo?: string, limite?: number): Promise<string> {
  const limit = limite || 10;
  const esHistorico = tipo === 'historicos';

  const estadosFiltro = esHistorico
    ? { not: SolicitudStatus.RECHAZADA }
    : { in: [SolicitudStatus.PENDIENTE, SolicitudStatus.APROBADA, SolicitudStatus.ENTREGADO] };

  const usuarios = await db.usuario.findMany({
    where: { activo: true, role: UserRole.USER },
    select: {
      nombre: true,
      apellido: true,
      email: true,
      _count: {
        select: {
          solicitudes: {
            where: { estado: estadosFiltro },
          },
        },
      },
    },
    orderBy: {
      solicitudes: { _count: 'desc' },
    },
    take: limit,
  });

  return JSON.stringify({
    tipo: tipo || 'activos',
    usuarios: usuarios.map(u => ({
      nombre: `${u.nombre} ${u.apellido}`,
      email: u.email,
      total_prestamos: u._count.solicitudes,
    })),
  });
}

export async function queryEstadisticasGenerales(): Promise<string> {
  const [
    totalUsuarios,
    totalEquipos,
    equiposDisponibles,
    totalSolicitudes,
    solicitudesPendientes,
    solicitudesAprobadas,
    solicitudesEntregadas,
    solicitudesRechazadas,
    prestamosActivos,
    prestamosAtrasados,
  ] = await Promise.all([
    db.usuario.count({ where: { activo: true } }),
    db.equipo.count({ where: { activo: true } }),
    db.equipo.count({ where: { activo: true, estado: EquipoStatus.DISPONIBLE } }),
    db.solicitud.count(),
    db.solicitud.count({ where: { estado: SolicitudStatus.PENDIENTE } }),
    db.solicitud.count({ where: { estado: SolicitudStatus.APROBADA } }),
    db.solicitud.count({ where: { estado: SolicitudStatus.ENTREGADO } }),
    db.solicitud.count({ where: { estado: SolicitudStatus.RECHAZADA } }),
    db.solicitud.count({ where: { estado: { in: [SolicitudStatus.APROBADA, SolicitudStatus.ENTREGADO] } } }),
    db.solicitud.count({
      where: {
        estado: SolicitudStatus.ENTREGADO,
        fechaFin: { lt: new Date() },
      },
    }),
  ]);

  // Calcular promedio de duración de préstamos
  const prestamosCompletados = await db.solicitud.findMany({
    where: {
      estado: SolicitudStatus.DEVUELTO,
      fechaInicio: { not: null },
      fechaFin: { not: null },
    },
    select: { fechaInicio: true, fechaFin: true },
    take: 100,
  });

  let duracionPromedio = 0;
  if (prestamosCompletados.length > 0) {
    const totalDias = prestamosCompletados.reduce((acc, p) => {
      if (p.fechaInicio && p.fechaFin) {
        const dias = Math.ceil((new Date(p.fechaFin).getTime() - new Date(p.fechaInicio).getTime()) / (1000 * 60 * 60 * 24));
        return acc + dias;
      }
      return acc;
    }, 0);
    duracionPromedio = Math.round(totalDias / prestamosCompletados.length);
  }

  return JSON.stringify({
    usuarios: { total: totalUsuarios },
    equipos: {
      total: totalEquipos,
      disponibles: equiposDisponibles,
      utilizacion: totalEquipos > 0 ? Math.round(((totalEquipos - equiposDisponibles) / totalEquipos) * 100) : 0,
    },
    solicitudes: {
      total: totalSolicitudes,
      pendientes: solicitudesPendientes,
      aprobadas: solicitudesAprobadas,
      entregadas: solicitudesEntregadas,
      rechazadas: solicitudesRechazadas,
    },
    prestamos: {
      activos: prestamosActivos,
      atrasados: prestamosAtrasados,
      duracion_promedio_dias: duracionPromedio,
    },
  });
}

async function queryEquiposPorCategoria(incluirPrestados?: boolean): Promise<string> {
  const equipos = await db.equipo.findMany({
    where: { activo: true },
    select: {
      codigo: true,
      nombre: true,
      categoria: true,
      marca: true,
      modelo: true,
      estado: true,
    },
  });

  const porCategoria = equipos.reduce((acc, e) => {
    if (!acc[e.categoria]) {
      acc[e.categoria] = {
        total: 0,
        disponibles: 0,
        prestados: 0,
        equipos: [],
      };
    }
    acc[e.categoria].total++;
    if (e.estado === EquipoStatus.DISPONIBLE) {
      acc[e.categoria].disponibles++;
    } else if (e.estado === EquipoStatus.PRESTADO) {
      acc[e.categoria].prestados++;
    }
    if (incluirPrestados !== false) {
      acc[e.categoria].equipos.push({
        codigo: e.codigo,
        nombre: e.nombre,
        marca: e.marca,
        modelo: e.modelo,
        estado: e.estado,
      });
    }
    return acc;
  }, {} as Record<string, { total: number; disponibles: number; prestados: number; equipos: unknown[] }>);

  return JSON.stringify({ categorias: porCategoria });
}

async function queryHistorialUsuario(email: string, limite?: number): Promise<string> {
  const limit = limite || 20;

  const usuario = await db.usuario.findFirst({
    where: { email },
    select: { id: true, nombre: true, apellido: true, email: true, role: true },
  });

  if (!usuario) {
    return JSON.stringify({ error: 'Usuario no encontrado' });
  }

  const solicitudes = await db.solicitud.findMany({
    where: { usuarioId: usuario.id },
    select: {
      codigo: true,
      estado: true,
      createdAt: true,
      fechaInicio: true,
      fechaFin: true,
      motivo: true,
      equipo: { select: { codigo: true, nombre: true, categoria: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return JSON.stringify({
    usuario: {
      nombre: `${usuario.nombre} ${usuario.apellido}`,
      email: usuario.email,
      rol: usuario.role,
    },
    historial: solicitudes.map(s => ({
      codigo: s.codigo,
      equipo: s.equipo.nombre,
      categoria: s.equipo.categoria,
      estado: s.estado,
      solicitado: s.createdAt,
      inicio: s.fechaInicio,
      fin: s.fechaFin,
      motivo: s.motivo,
    })),
    total: solicitudes.length,
  });
}

async function queryPrestamosPorCategoria(periodoDias?: number): Promise<string> {
  const dias = periodoDias || 30;
  const fechaInicio = new Date();
  fechaInicio.setDate(fechaInicio.getDate() - dias);

  const solicitudes = await db.solicitud.findMany({
    where: {
      createdAt: { gte: fechaInicio },
      estado: { not: SolicitudStatus.RECHAZADA },
    },
    select: {
      equipo: { select: { categoria: true } },
    },
  });

  const porCategoria = solicitudes.reduce((acc, s) => {
    const cat = s.equipo.categoria;
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return JSON.stringify({
    periodo_dias: dias,
    total_solicitudes: solicitudes.length,
    por_categoria: porCategoria,
  });
}

async function queryDuracionPrestamos(porCategoria?: boolean): Promise<string> {
  const prestamos = await db.solicitud.findMany({
    where: {
      estado: SolicitudStatus.DEVUELTO,
      fechaInicio: { not: null },
      fechaFin: { not: null },
    },
    select: {
      fechaInicio: true,
      fechaFin: true,
      equipo: { select: { categoria: true } },
    },
    take: 200,
  });

  if (porCategoria) {
    const porCat: Record<string, { total: number; suma_dias: number }> = {};
    
    prestamos.forEach(p => {
      if (p.fechaInicio && p.fechaFin) {
        const cat = p.equipo.categoria;
        if (!porCat[cat]) {
          porCat[cat] = { total: 0, suma_dias: 0 };
        }
        const dias = Math.ceil((new Date(p.fechaFin).getTime() - new Date(p.fechaInicio).getTime()) / (1000 * 60 * 60 * 24));
        porCat[cat].total++;
        porCat[cat].suma_dias += dias;
      }
    });

    const resultado = Object.entries(porCat).map(([cat, data]) => ({
      categoria: cat,
      promedio_dias: Math.round(data.suma_dias / data.total),
      muestras: data.total,
    }));

    return JSON.stringify({ por_categoria: resultado });
  }

  const totalDias = prestamos.reduce((acc, p) => {
    if (p.fechaInicio && p.fechaFin) {
      return acc + Math.ceil((new Date(p.fechaFin).getTime() - new Date(p.fechaInicio).getTime()) / (1000 * 60 * 60 * 24));
    }
    return acc;
  }, 0);

  return JSON.stringify({
    muestras: prestamos.length,
    duracion_promedio_dias: prestamos.length > 0 ? Math.round(totalDias / prestamos.length) : 0,
    minimo: 1,
    maximo: 14, // Based on typical loan periods
  });
}

async function queryTasaAprobacion(periodoDias?: number): Promise<string> {
  const dias = periodoDias || 30;
  const fechaInicio = new Date();
  fechaInicio.setDate(fechaInicio.getDate() - dias);

  const [total, aprobadas, rechazadas, pendientes] = await Promise.all([
    db.solicitud.count({
      where: { createdAt: { gte: fechaInicio } },
    }),
    db.solicitud.count({
      where: {
        createdAt: { gte: fechaInicio },
        estado: { in: [SolicitudStatus.APROBADA, SolicitudStatus.ENTREGADO, SolicitudStatus.DEVUELTO] },
      },
    }),
    db.solicitud.count({
      where: { createdAt: { gte: fechaInicio }, estado: SolicitudStatus.RECHAZADA },
    }),
    db.solicitud.count({
      where: { createdAt: { gte: fechaInicio }, estado: SolicitudStatus.PENDIENTE },
    }),
  ]);

  const resueltas = aprobadas + rechazadas;
  const tasaAprobacion = resueltas > 0 ? Math.round((aprobadas / resueltas) * 100) : 0;

  return JSON.stringify({
    periodo_dias: dias,
    total_solicitudes: total,
    aprobadas,
    rechazadas,
    pendientes,
    tasa_aprobacion: tasaAprobacion,
  });
}

export async function queryDevolucionesAtrasadas(limite?: number): Promise<string> {
  const limit = limite || 20;
  
  // Get current date and set to start of day
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  
  console.log(`[queryDevolucionesAtrasadas] Buscando préstamos atrasados. Fecha actual: ${hoy.toISOString()}`);
  
  // Find all ENTREGADO loans where fechaFin < today
  const solicitudes = await db.solicitud.findMany({
    where: {
      estado: SolicitudStatus.ENTREGADO,
      fechaFin: { lt: hoy },
    },
    select: {
      id: true,
      codigo: true,
      fechaFin: true,
      usuario: { select: { nombre: true, apellido: true, email: true } },
      equipo: { select: { codigo: true, nombre: true, categoria: true } },
    },
    orderBy: { fechaFin: 'asc' },
    take: limit,
  });
  
  console.log(`[queryDevolucionesAtrasadas] Encontrados ${solicitudes.length} préstamos atrasados`);
  
  const items = solicitudes.map(s => {
    const fechaFin = new Date(s.fechaFin);
    fechaFin.setHours(0, 0, 0, 0);
    const diffTime = hoy.getTime() - fechaFin.getTime();
    const diasRetraso = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return {
      codigo: s.codigo,
      equipo: s.equipo.nombre,
      equipo_codigo: s.equipo.codigo,
      categoria: s.equipo.categoria,
      usuario: `${s.usuario.nombre} ${s.usuario.apellido}`,
      usuario_email: s.usuario.email,
      fecha_devolucion_esperada: s.fechaFin.toISOString().split('T')[0],
      dias_retraso: diasRetraso,
    };
  });
  
  return JSON.stringify({
    total: items.length,
    devoluciones_atrasadas: items,
    mensaje: items.length > 0 
      ? `Hay ${items.length} préstamo(s) con devolución atrasada.` 
      : 'No hay préstamos con devolución atrasada actualmente.',
  });
}

// ============================================
// LOAN CREATION TOOLS IMPLEMENTATION
// ============================================

// Equipment recommendations by use type
const EQUIPOS_POR_TIPO_USO: Record<string, string[]> = {
  presentacion: ['Proyector', 'Pantalla', 'Micrófono', 'Trípode'],
  grabacion_video: ['Cámara', 'Trípode', 'Micrófono', 'Iluminación'],
  grabacion_audio: ['Micrófono', 'Trípode'],
  fotografia: ['Cámara', 'Trípode', 'Iluminación'],
  podcast: ['Micrófono'],
  streaming: ['Cámara', 'Micrófono', 'Trípode', 'Iluminación'],
  computo: ['Computadora', 'Pantalla'],
};

export async function buscarEquiposDisponibles(
  tipoUso?: string,
  categoria?: string,
  busquedaGeneralRaw?: string
): Promise<string> {
  const busquedaGeneral = busquedaGeneralRaw ? busquedaGeneralRaw.replace(/[()]/g, '').trim() : undefined;
  
  // Build where clause
  const whereClause: Record<string, any> = {
    activo: true,
    estado: 'DISPONIBLE',
  };

  if (categoria) {
    whereClause.categoria = categoria;
  }

  if (busquedaGeneral) {
    whereClause.OR = [
      { nombre: { contains: busquedaGeneral } },
      { descripcion: { contains: busquedaGeneral } },
      { marca: { contains: busquedaGeneral } },
      { modelo: { contains: busquedaGeneral } },
    ];
  }

  // If tipo_uso is specified, filter by recommended categories
  let categoriasRecomendadas: string[] | undefined;
  if (tipoUso && EQUIPOS_POR_TIPO_USO[tipoUso]) {
    categoriasRecomendadas = EQUIPOS_POR_TIPO_USO[tipoUso];
    if (!categoria) {
      whereClause.categoria = { in: categoriasRecomendadas };
    }
  }

  const equipos = await db.equipo.findMany({
    where: whereClause,
    select: {
      id: true,
      codigo: true,
      nombre: true,
      categoria: true,
      marca: true,
      modelo: true,
      descripcion: true,
      estado: true,
    },
    orderBy: [{ categoria: 'asc' }, { nombre: 'asc' }],
    take: 20,
  });

  // Group by category for easier reading
  const porCategoria = equipos.reduce((acc, e) => {
    if (!acc[e.categoria]) {
      acc[e.categoria] = [];
    }
    acc[e.categoria].push({
      id: e.id,
      codigo: e.codigo,
      nombre: e.nombre,
      marca: e.marca,
      modelo: e.modelo,
      descripcion: e.descripcion,
    });
    return acc;
  }, {} as Record<string, unknown[]>);

  return JSON.stringify({
    tipo_uso: tipoUso || null,
    total_encontrados: equipos.length,
    por_categoria: porCategoria,
    categorias_recomendadas: tipoUso ? categoriasRecomendadas : null,
  });
}

async function crearSolicitudPrestamo(
  context: ToolExecutionContext,
  equipos: Array<{ equipo_id?: string; equipo_codigo?: string }>,
  fechaInicioStr?: string,
  fechaFinStr?: string,
  motivo?: string
): Promise<string> {
  // Validate equipment list
  if (!equipos || equipos.length === 0) {
    return JSON.stringify({ error: 'No se especificaron equipos para el préstamo' });
  }

  // Calculate dates
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  let fechaInicio: Date;
  let fechaFin: Date;

  if (fechaInicioStr) {
    fechaInicio = new Date(fechaInicioStr + (fechaInicioStr.includes('T') ? '' : 'T12:00:00'));
  } else {
    // Default: tomorrow
    fechaInicio = new Date(hoy);
    fechaInicio.setDate(fechaInicio.getDate() + 1);
  }

  if (fechaFinStr) {
    fechaFin = new Date(fechaFinStr + (fechaFinStr.includes('T') ? '' : 'T12:00:00'));
  } else {
    // Default: 7 days after start
    fechaFin = new Date(fechaInicio);
    fechaFin.setDate(fechaFin.getDate() + 7);
  }

  // Validate dates
  fechaInicio.setHours(0, 0, 0, 0);
  fechaFin.setHours(23, 59, 59, 999);

  if (fechaInicio <= hoy) {
    return JSON.stringify({ error: 'La fecha de inicio debe ser posterior a hoy' });
  }

  if (fechaFin <= fechaInicio) {
    return JSON.stringify({ error: 'La fecha de fin debe ser posterior a la fecha de inicio' });
  }

  // Check active loans count
  const prestamosActivos = await db.solicitud.count({
    where: {
      usuarioId: context.userId,
      estado: { in: [SolicitudStatus.PENDIENTE, SolicitudStatus.APROBADA, SolicitudStatus.ENTREGADO] },
    },
  });

  if (prestamosActivos + equipos.length > 8) {
    return JSON.stringify({
      error: `Límite excedido: tienes ${prestamosActivos} préstamos activos y solicitas ${equipos.length}. El máximo es 8.`,
      prestamos_actuales: prestamosActivos,
      equipos_solicitados: equipos.length,
    });
  }

  // Resolve equipment IDs
  const equiposAReservar: Array<{ id: string; nombre: string; codigo: string }> = [];

  for (const eq of equipos) {
    let equipo;
    if (eq.equipo_id) {
      const idLimpio = eq.equipo_id.replace(/[()]/g, '').trim();
      equipo = await db.equipo.findFirst({
        where: { id: idLimpio, activo: true },
        select: { id: true, nombre: true, codigo: true, estado: true },
      });
    } else if (eq.equipo_codigo) {
      const codigoLimpio = eq.equipo_codigo.replace(/[()]/g, '').trim();
      equipo = await db.equipo.findFirst({
        where: { codigo: codigoLimpio, activo: true },
        select: { id: true, nombre: true, codigo: true, estado: true },
      });
    }

    if (!equipo) {
      return JSON.stringify({ error: `Equipo no encontrado: ${eq.equipo_id || eq.equipo_codigo}` });
    }

    equiposAReservar.push(equipo);
  }

  // Check availability for all equipment
  for (const equipo of equiposAReservar) {
    const conflictos = await db.solicitud.findFirst({
      where: {
        equipoId: equipo.id,
        estado: { in: [SolicitudStatus.PENDIENTE, SolicitudStatus.APROBADA, SolicitudStatus.ENTREGADO] },
        OR: [
          { fechaInicio: { lte: fechaFin }, fechaFin: { gte: fechaInicio } },
        ],
      },
    });

    if (conflictos) {
      return JSON.stringify({
        error: `El equipo ${equipo.nombre} (${equipo.codigo}) no está disponible para las fechas seleccionadas`,
        equipo: equipo.nombre,
        codigo: equipo.codigo,
      });
    }
  }

  // Generate codigo for each solicitud
  const fechaCod = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const createdSolicitudes = [];

  // Create all solicitudes in a transaction
  const result = await db.$transaction(async (tx) => {
    for (const equipo of equiposAReservar) {
      // Get count for today for unique codigo
      const countHoy = await tx.solicitud.count({
        where: {
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      });

      const codigo = `SOL-${fechaCod}-${String(countHoy + 1).padStart(4, '0')}`;

      const solicitud = await tx.solicitud.create({
        data: {
          codigo,
          usuarioId: context.userId,
          equipoId: equipo.id,
          fechaInicio,
          fechaFin,
          motivo: motivo || `Préstamo solicitado vía Asistente IA`,
          estado: SolicitudStatus.PENDIENTE,
        },
        select: {
          id: true,
          codigo: true,
          equipo: { select: { nombre: true, codigo: true } },
          fechaInicio: true,
          fechaFin: true,
          estado: true,
        },
      });

      createdSolicitudes.push(solicitud);
    }
    return createdSolicitudes;
  });

  return JSON.stringify({
    success: true,
    message: `Se crearon ${result.length} solicitud(es) de préstamo exitosamente`,
    solicitudes: result.map(s => ({
      codigo: s.codigo,
      equipo: s.equipo.nombre,
      fecha_inicio: s.fechaInicio,
      fecha_fin: s.fechaFin,
      estado: s.estado,
    })),
  });
}

async function verificarDisponibilidad(
  equiposIds: string[],
  fechaInicioStr?: string,
  fechaFinStr?: string
): Promise<string> {
  if (!equiposIds || equiposIds.length === 0) {
    return JSON.stringify({ error: 'No se especificaron equipos para verificar' });
  }

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  let fechaInicio: Date;
  let fechaFin: Date;

  if (fechaInicioStr) {
    fechaInicio = new Date(fechaInicioStr + (fechaInicioStr.includes('T') ? '' : 'T12:00:00'));
  } else {
    fechaInicio = new Date(hoy);
    fechaInicio.setDate(fechaInicio.getDate() + 1);
  }

  if (fechaFinStr) {
    fechaFin = new Date(fechaFinStr + (fechaFinStr.includes('T') ? '' : 'T12:00:00'));
  } else {
    fechaFin = new Date(fechaInicio);
    fechaFin.setDate(fechaFin.getDate() + 7);
  }

  fechaInicio.setHours(0, 0, 0, 0);
  fechaFin.setHours(23, 59, 59, 999);

  const resultados = [];

  for (const equipoIdOrCodeRaw of equiposIds) {
    const equipoIdOrCode = equipoIdOrCodeRaw.replace(/[()]/g, '').trim();

    // Try to find by ID first, then by code
    let equipo = await db.equipo.findFirst({
      where: { id: equipoIdOrCode, activo: true },
      select: { id: true, codigo: true, nombre: true, categoria: true, estado: true },
    });
    
    if (!equipo) {
      equipo = await db.equipo.findFirst({
        where: { codigo: equipoIdOrCode, activo: true },
        select: { id: true, codigo: true, nombre: true, categoria: true, estado: true },
      });
    }

    if (!equipo) {
      resultados.push({
        id: equipoIdOrCode,
        encontrado: false,
        disponible: false,
        motivo: 'Equipo no encontrado',
      });
      continue;
    }

    // Check for conflicts
    const conflictos = await db.solicitud.findFirst({
      where: {
        equipoId: equipo.id,
        estado: { in: [SolicitudStatus.PENDIENTE, SolicitudStatus.APROBADA, SolicitudStatus.ENTREGADO] },
        OR: [
          { fechaInicio: { lte: fechaFin }, fechaFin: { gte: fechaInicio } },
        ],
      },
      select: { codigo: true, fechaInicio: true, fechaFin: true },
    });

    resultados.push({
      id: equipo.id,
      codigo: equipo.codigo,
      nombre: equipo.nombre,
      categoria: equipo.categoria,
      encontrado: true,
      disponible: !conflictos,
      conflicto: conflictos ? {
        codigo_solicitud: conflictos.codigo,
        desde: conflictos.fechaInicio,
        hasta: conflictos.fechaFin,
      } : null,
    });
  }

  return JSON.stringify({
    periodo: {
      inicio: fechaInicio,
      fin: fechaFin,
    },
    equipos: resultados,
    total_disponibles: resultados.filter(r => r.disponible).length,
  });
}

export async function misPrestamosActivos(userId: string): Promise<string> {
  const solicitudes = await db.solicitud.findMany({
    where: {
      usuarioId: userId,
      estado: { in: [SolicitudStatus.PENDIENTE, SolicitudStatus.APROBADA, SolicitudStatus.ENTREGADO] },
    },
    select: {
      codigo: true,
      estado: true,
      fechaInicio: true,
      fechaFin: true,
      motivo: true,
      equipo: { select: { codigo: true, nombre: true, categoria: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const prestamos = solicitudes.map(s => {
    const fechaFin = new Date(s.fechaFin);
    const esAtrasado = s.estado === SolicitudStatus.ENTREGADO && fechaFin < hoy;
    const diasRestantes = esAtrasado
      ? Math.ceil((hoy.getTime() - fechaFin.getTime()) / (1000 * 60 * 60 * 24))
      : Math.ceil((fechaFin.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));

    return {
      codigo: s.codigo,
      equipo: s.equipo.nombre,
      categoria: s.equipo.categoria,
      estado: s.estado,
      fecha_inicio: s.fechaInicio,
      fecha_fin: s.fechaFin,
      dias_restantes: s.estado === SolicitudStatus.ENTREGADO ? (esAtrasado ? -diasRestantes : diasRestantes) : null,
      es_atrasado: esAtrasado,
      motivo: s.motivo,
    };
  });

  return JSON.stringify({
    total: prestamos.length,
    pendientes: prestamos.filter(p => p.estado === 'PENDIENTE').length,
    activos: prestamos.filter(p => p.estado === 'ENTREGADO').length,
    atrasados: prestamos.filter(p => p.es_atrasado).length,
    prestamos,
  });
}
