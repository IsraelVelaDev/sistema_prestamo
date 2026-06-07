'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { 
  Monitor, 
  CheckCircle, 
  Clock, 
  Package, 
  Plus, 
  FileText, 
  RotateCcw,
  TrendingUp,
  AlertCircle
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useAuthHeaders } from '@/hooks/use-auth-fetch'
import type { DashboardStats, Solicitud, Equipo } from '@/types'

interface AdminDashboardProps {
  onNavigate?: (view: string) => void
}

interface RecentActivity {
  id: string
  type: 'solicitud' | 'devolucion' | 'equipo'
  action: string
  description: string
  timestamp: Date
  status?: string
}

export function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const { toast } = useToast()
  const { getHeaders } = useAuthHeaders()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    setIsLoading(true)
    try {
      // Fetch stats with auth headers
      const [equiposRes, solicitudesRes] = await Promise.all([
        fetch('/api/equipos', { headers: getHeaders() }),
        fetch('/api/solicitudes', { headers: getHeaders() })
      ])

      const equiposData = await equiposRes.json()
      const solicitudesData = await solicitudesRes.json()

      if (equiposData.success && solicitudesData.success) {
        const equipos: Equipo[] = equiposData.data || []
        const solicitudes: Solicitud[] = solicitudesData.data?.data || solicitudesData.data || []

        // Calculate stats
        const calculatedStats: DashboardStats = {
          totalEquipos: equipos.length,
          equiposDisponibles: equipos.filter(e => e.estado === 'DISPONIBLE').length,
          equiposPrestados: equipos.filter(e => e.estado === 'PRESTADO').length,
          equiposMantenimiento: equipos.filter(e => e.estado === 'MANTENIMIENTO').length,
          solicitudesPendientes: solicitudes.filter(s => s.estado === 'PENDIENTE').length,
          solicitudesAprobadas: solicitudes.filter(s => s.estado === 'APROBADA').length,
          solicitudesActivas: solicitudes.filter(s => 
            ['PENDIENTE', 'APROBADA', 'ENTREGADO'].includes(s.estado)
          ).length,
          totalUsuarios: 0
        }

        setStats(calculatedStats)

        // Build recent activity from solicitudes
        const activities: RecentActivity[] = solicitudes
          .slice(0, 10)
          .map((sol: Solicitud) => ({
            id: sol.id,
            type: 'solicitud' as const,
            action: getActionFromStatus(sol.estado),
            description: `Solicitud ${sol.codigo}`,
            timestamp: new Date(sol.updatedAt),
            status: sol.estado
          }))
        
        setRecentActivity(activities.sort((a, b) => 
          b.timestamp.getTime() - a.timestamp.getTime()
        ).slice(0, 8))
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los datos del dashboard',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const getActionFromStatus = (status: string): string => {
    const actions: Record<string, string> = {
      'PENDIENTE': 'Nueva solicitud',
      'APROBADA': 'Solicitud aprobada',
      'RECHAZADA': 'Solicitud rechazada',
      'ENTREGADO': 'Equipo entregado',
      'DEVUELTO': 'Equipo devuelto',
      'CANCELADA': 'Solicitud cancelada'
    }
    return actions[status] || 'Actualización'
  }

  const getStatusBadgeVariant = (status?: string): "default" | "secondary" | "destructive" | "outline" => {
    if (!status) return "secondary"
    switch (status) {
      case 'PENDIENTE': return "outline"
      case 'APROBADA': return "default"
      case 'RECHAZADA': return "destructive"
      case 'ENTREGADO': return "default"
      case 'DEVUELTO': return "secondary"
      default: return "secondary"
    }
  }

  const formatDate = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Hace un momento'
    if (minutes < 60) return `Hace ${minutes} min`
    if (hours < 24) return `Hace ${hours} h`
    return `Hace ${days} días`
  }

  const statCards = stats ? [
    {
      title: 'Total Equipos',
      value: stats.totalEquipos,
      icon: Monitor,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    {
      title: 'Disponibles',
      value: stats.equiposDisponibles,
      icon: CheckCircle,
      color: 'text-green-600',
      bgColor: 'bg-green-50'
    },
    {
      title: 'Solicitudes Pendientes',
      value: stats.solicitudesPendientes,
      icon: Clock,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50'
    },
    {
      title: 'Préstamos Activos',
      value: stats.solicitudesActivas,
      icon: Package,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50'
    }
  ] : []

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </p>
                  <p className="text-3xl font-bold mt-1">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-full ${stat.bgColor}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Acciones Rápidas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button 
              onClick={() => onNavigate?.('equipos')}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Nuevo Equipo
            </Button>
            <Button 
              variant="outline"
              onClick={() => onNavigate?.('solicitudes')}
              className="flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              Ver Solicitudes
            </Button>
            <Button 
              variant="outline"
              onClick={() => onNavigate?.('devoluciones')}
              className="flex items-center gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Registrar Devolución
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Actividad Reciente
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No hay actividad reciente
              </div>
            ) : (
              <ScrollArea className="h-80">
                <div className="space-y-4 pr-4">
                  {recentActivity.map((activity) => (
                    <div 
                      key={activity.id} 
                      className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <div className="mt-0.5">
                        <AlertCircle className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{activity.action}</p>
                        <p className="text-sm text-muted-foreground truncate">
                          {activity.description}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDate(activity.timestamp)}
                        </p>
                      </div>
                      {activity.status && (
                        <Badge variant={getStatusBadgeVariant(activity.status)} className="shrink-0">
                          {activity.status}
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-600">
              <AlertCircle className="h-5 w-5" />
              Alertas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats && stats.solicitudesPendientes > 0 && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-yellow-50 border border-yellow-200">
                  <Clock className="h-5 w-5 text-yellow-600 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-yellow-800">
                      {stats.solicitudesPendientes} solicitudes pendientes
                    </p>
                    <p className="text-xs text-yellow-600">
                      Requiere atención
                    </p>
                  </div>
                </div>
              )}
              {stats && stats.equiposMantenimiento > 0 && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-orange-50 border border-orange-200">
                  <Monitor className="h-5 w-5 text-orange-600 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-orange-800">
                      {stats.equiposMantenimiento} equipos en mantenimiento
                    </p>
                    <p className="text-xs text-orange-600">
                      No disponibles para préstamo
                    </p>
                  </div>
                </div>
              )}
              {stats && stats.solicitudesPendientes === 0 && stats.equiposMantenimiento === 0 && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-green-50 border border-green-200">
                  <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-green-800">
                      Todo en orden
                    </p>
                    <p className="text-xs text-green-600">
                      No hay alertas pendientes
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
