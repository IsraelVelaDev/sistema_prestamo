'use client'

import { useEffect, useState } from 'react'
import { StatsCard } from './StatsCard'
import { MonthlyChart, CHART_COLORS, ESTADO_COLORS } from './MonthlyChart'
import { FileText, CheckCircle, Clock, Users, Package, TrendingUp } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'

interface ReporteData {
  periodo: {
    year: number
    month: number
    monthName: string
    fechaInicio: string
    fechaFin: string
  }
  resumen: {
    totalSolicitudes: number
    solicitudesCompletadas: number
    promedioDiasPrestamo: number
  }
  porEstado: Array<{
    estado: string
    count: number
  }>
  porCategoria: Array<{
    categoria: string
    count: number
  }>
  topUsuarios: Array<{
    id: string
    nombre: string
    email: string
    totalSolicitudes: number
  }>
  topEquipos: Array<{
    id: string
    codigo: string
    nombre: string
    categoria: string
    totalSolicitudes: number
  }>
}

interface ReportesViewProps {
  year: number
  month: number
}

// Estado labels in Spanish
const ESTADO_LABELS: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  APROBADA: 'Aprobada',
  RECHAZADA: 'Rechazada',
  ENTREGADO: 'Entregado',
  DEVUELTO: 'Devuelto',
  CANCELADA: 'Cancelada',
}

export function ReportesView({ year, month }: ReportesViewProps) {
  const [reporte, setReporte] = useState<ReporteData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchReporte = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await fetch(`/api/reportes/mensual?year=${year}&month=${month}`)
        if (!response.ok) {
          throw new Error('Error al cargar el reporte')
        }
        const data = await response.json()
        setReporte(data.reporte)
      } catch (err) {
        console.error('Error fetching report:', err)
        setError('No se pudo cargar el reporte mensual')
      } finally {
        setIsLoading(false)
      }
    }

    fetchReporte()
  }, [year, month])

  if (isLoading) {
    return <ReportesViewSkeleton />
  }

  if (error || !reporte) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">{error || 'No hay datos disponibles'}</p>
      </div>
    )
  }

  // Prepare data for charts
  const estadoChartData = reporte.porEstado.map((item) => ({
    name: ESTADO_LABELS[item.estado] || item.estado,
    value: item.count,
    fill: ESTADO_COLORS[item.estado] || CHART_COLORS[0],
  }))

  const categoriaChartData = reporte.porCategoria.map((item, index) => ({
    name: item.categoria,
    value: item.count,
    fill: CHART_COLORS[index % CHART_COLORS.length],
  }))

  const usuariosChartData = reporte.topUsuarios.map((item, index) => ({
    name: item.nombre.length > 20 ? item.nombre.substring(0, 20) + '...' : item.nombre,
    value: item.totalSolicitudes,
    fill: CHART_COLORS[index % CHART_COLORS.length],
  }))

  const equiposChartData = reporte.topEquipos.map((item, index) => ({
    name: item.nombre.length > 20 ? item.nombre.substring(0, 20) + '...' : item.nombre,
    value: item.totalSolicitudes,
    fill: CHART_COLORS[index % CHART_COLORS.length],
  }))

  // Calculate pending requests
  const pendientesCount = reporte.porEstado.find((e) => e.estado === 'PENDIENTE')?.count || 0

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Solicitudes"
          value={reporte.resumen.totalSolicitudes}
          icon={FileText}
          iconClassName="bg-blue-100"
        />
        <StatsCard
          title="Solicitudes Completadas"
          value={reporte.resumen.solicitudesCompletadas}
          icon={CheckCircle}
          iconClassName="bg-emerald-100"
        />
        <StatsCard
          title="Pendientes"
          value={pendientesCount}
          icon={Clock}
          iconClassName="bg-amber-100"
        />
        <StatsCard
          title="Promedio Días Préstamo"
          value={`${reporte.resumen.promedioDiasPrestamo} días`}
          icon={TrendingUp}
          iconClassName="bg-violet-100"
        />
      </div>

      {/* Charts Row 1: Estado Pie Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MonthlyChart
          type="pie"
          title="Estado de Solicitudes"
          description="Distribución por estado actual"
          data={estadoChartData}
        />

        <MonthlyChart
          type="bar"
          title="Préstamos por Categoría"
          description="Número de solicitudes por tipo de equipo"
          data={categoriaChartData}
        />
      </div>

      {/* Charts Row 2: Top Usuarios and Equipos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {usuariosChartData.length > 0 && (
          <MonthlyChart
            type="horizontal-bar"
            title="Top 10 Usuarios"
            description="Usuarios con más solicitudes"
            data={usuariosChartData}
          />
        )}

        {equiposChartData.length > 0 && (
          <MonthlyChart
            type="horizontal-bar"
            title="Top 10 Equipos"
            description="Equipos más solicitados"
            data={equiposChartData}
          />
        )}
      </div>

      {/* Empty state for no data */}
      {reporte.resumen.totalSolicitudes === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <FileText className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">Sin datos para mostrar</h3>
          <p className="text-muted-foreground">
            No hay solicitudes registradas para {reporte.periodo.monthName} {reporte.periodo.year}
          </p>
        </div>
      )}
    </div>
  )
}

function ReportesViewSkeleton() {
  return (
    <div className="space-y-6">
      {/* Stats Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-xl border p-6 shadow-sm">
            <Skeleton className="h-4 w-24 mb-2" />
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </div>

      {/* Charts Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-[380px] rounded-xl" />
        <Skeleton className="h-[380px] rounded-xl" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-[430px] rounded-xl" />
        <Skeleton className="h-[430px] rounded-xl" />
      </div>
    </div>
  )
}
