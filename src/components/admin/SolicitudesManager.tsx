'use client'

import { useEffect, useState } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  FileText,
  Eye,
  Check,
  X,
  Package,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  RotateCcw
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useAuthHeaders } from '@/hooks/use-auth-fetch'
import type { Solicitud, SolicitudStatus, SolicitudWithRelations, ApiResponse } from '@/types'
import { SolicitudDetailModal } from './SolicitudDetailModal'

const ESTADOS_SOLICITUD: { value: SolicitudStatus; label: string }[] = [
  { value: 'PENDIENTE', label: 'Pendiente' },
  { value: 'APROBADA', label: 'Aprobada' },
  { value: 'RECHAZADA', label: 'Rechazada' },
  { value: 'ENTREGADO', label: 'Entregado' },
  { value: 'DEVUELTO', label: 'Devuelto' },
  { value: 'CANCELADA', label: 'Cancelada' },
]

interface SolicitudesManagerProps {
  onRefresh?: () => void
}

export function SolicitudesManager({ onRefresh }: SolicitudesManagerProps) {
  const { toast } = useToast()
  const { getHeaders } = useAuthHeaders()
  const [solicitudes, setSolicitudes] = useState<SolicitudWithRelations[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filterEstado, setFilterEstado] = useState<string>('todos')

  // Modal states
  const [selectedSolicitud, setSelectedSolicitud] = useState<SolicitudWithRelations | null>(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    fetchSolicitudes()
  }, [])

  const fetchSolicitudes = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterEstado && filterEstado !== 'todos') {
        params.append('estado', filterEstado)
      }

      const response = await fetch(`/api/solicitudes?${params.toString()}`, {
        headers: getHeaders(),
      })
      const data = await response.json()

      if (data.success && data.data) {
        // Handle paginated response
        const solicitudesData = data.data.data || data.data
        setSolicitudes(solicitudesData)
      } else {
        throw new Error(data.error || 'Error al cargar solicitudes')
      }
    } catch (error) {
      console.error('Error fetching solicitudes:', error)
      toast({
        title: 'Error',
        description: 'No se pudieron cargar las solicitudes',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchSolicitudes()
  }, [filterEstado])

  const getEstadoBadgeVariant = (estado: SolicitudStatus): "default" | "secondary" | "destructive" | "outline" => {
    switch (estado) {
      case 'PENDIENTE': return 'outline'
      case 'APROBADA': return 'default'
      case 'RECHAZADA': return 'destructive'
      case 'ENTREGADO': return 'secondary'
      case 'DEVUELTO': return 'secondary'
      case 'CANCELADA': return 'secondary'
      default: return 'secondary'
    }
  }

  const getEstadoIcon = (estado: SolicitudStatus) => {
    switch (estado) {
      case 'PENDIENTE': return <Clock className="h-3 w-3" />
      case 'APROBADA': return <CheckCircle className="h-3 w-3" />
      case 'RECHAZADA': return <XCircle className="h-3 w-3" />
      case 'ENTREGADO': return <Package className="h-3 w-3" />
      case 'DEVUELTO': return <RotateCcw className="h-3 w-3" />
      case 'CANCELADA': return <XCircle className="h-3 w-3" />
      default: return null
    }
  }

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  const handleViewDetails = (solicitud: SolicitudWithRelations) => {
    setSelectedSolicitud(solicitud)
    setIsDetailModalOpen(true)
  }

  const handleAprobar = async (solicitud: SolicitudWithRelations) => {
    setIsProcessing(true)
    try {
      const response = await fetch(`/api/solicitudes/${solicitud.id}/aprobar`, {
        method: 'POST',
        headers: getHeaders(),
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: 'Solicitud aprobada',
          description: 'La solicitud ha sido aprobada correctamente'
        })
        fetchSolicitudes()
        onRefresh?.()
      } else {
        throw new Error(data.error || 'Error al aprobar la solicitud')
      }
    } catch (error) {
      console.error('Error approving solicitud:', error)
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'No se pudo aprobar la solicitud',
        variant: 'destructive'
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleRechazar = async (solicitud: SolicitudWithRelations, motivoRechazo: string) => {
    if (!motivoRechazo.trim()) {
      toast({
        title: 'Error',
        description: 'Debe proporcionar un motivo de rechazo',
        variant: 'destructive'
      })
      return
    }

    setIsProcessing(true)
    try {
      const response = await fetch(`/api/solicitudes/${solicitud.id}/rechazar`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ motivoRechazo })
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: 'Solicitud rechazada',
          description: 'La solicitud ha sido rechazada'
        })
        fetchSolicitudes()
        onRefresh?.()
      } else {
        throw new Error(data.error || 'Error al rechazar la solicitud')
      }
    } catch (error) {
      console.error('Error rejecting solicitud:', error)
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'No se pudo rechazar la solicitud',
        variant: 'destructive'
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleEntregar = async (solicitud: SolicitudWithRelations) => {
    setIsProcessing(true)
    try {
      const response = await fetch(`/api/solicitudes/${solicitud.id}/entregar`, {
        method: 'POST',
        headers: getHeaders(),
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: 'Equipo entregado',
          description: 'El equipo ha sido marcado como entregado'
        })
        fetchSolicitudes()
        onRefresh?.()
      } else {
        throw new Error(data.error || 'Error al entregar el equipo')
      }
    } catch (error) {
      console.error('Error delivering solicitud:', error)
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'No se pudo entregar el equipo',
        variant: 'destructive'
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleCloseDetailModal = () => {
    setIsDetailModalOpen(false)
    setSelectedSolicitud(null)
  }

  const handleActionFromModal = (action: string, data?: { motivoRechazo?: string }) => {
    if (!selectedSolicitud) return

    switch (action) {
      case 'aprobar':
        handleAprobar(selectedSolicitud)
        break
      case 'rechazar':
        if (data?.motivoRechazo) {
          handleRechazar(selectedSolicitud, data.motivoRechazo)
        }
        break
      case 'entregar':
        handleEntregar(selectedSolicitud)
        break
    }
    handleCloseDetailModal()
  }

  return (
    <div className="space-y-6">
      {/* Header and Filters */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Gestión de Solicitudes
            </CardTitle>
            <Select value={filterEstado} onValueChange={setFilterEstado}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filtrar por estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los estados</SelectItem>
                {ESTADOS_SOLICITUD.map((estado) => (
                  <SelectItem key={estado.value} value={estado.value}>
                    {estado.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">
              Cargando solicitudes...
            </div>
          ) : solicitudes.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No se encontraron solicitudes</p>
              {filterEstado !== 'todos' && (
                <Button variant="link" onClick={() => setFilterEstado('todos')}>
                  Limpiar filtro
                </Button>
              )}
            </div>
          ) : (
            <ScrollArea className="h-[500px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Solicitante</TableHead>
                    <TableHead>Equipo</TableHead>
                    <TableHead>Fecha Inicio</TableHead>
                    <TableHead>Fecha Fin</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {solicitudes.map((solicitud) => (
                    <TableRow key={solicitud.id}>
                      <TableCell className="font-mono text-sm">{solicitud.codigo}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">
                            {solicitud.usuario?.nombre} {solicitud.usuario?.apellido}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {solicitud.usuario?.email}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{solicitud.equipo?.nombre}</p>
                          <p className="text-xs text-muted-foreground">
                            {solicitud.equipo?.codigo}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(solicitud.fechaInicio)}</TableCell>
                      <TableCell>{formatDate(solicitud.fechaFin)}</TableCell>
                      <TableCell>
                        <Badge variant={getEstadoBadgeVariant(solicitud.estado)} className="flex items-center gap-1 w-fit">
                          {getEstadoIcon(solicitud.estado)}
                          {ESTADOS_SOLICITUD.find(e => e.value === solicitud.estado)?.label || solicitud.estado}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleViewDetails(solicitud)}
                            title="Ver detalles"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {solicitud.estado === 'PENDIENTE' && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleAprobar(solicitud)}
                                title="Aprobar"
                                className="text-green-600 hover:text-green-700"
                                disabled={isProcessing}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleViewDetails(solicitud)}
                                title="Rechazar"
                                className="text-red-600 hover:text-red-700"
                                disabled={isProcessing}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                          {solicitud.estado === 'APROBADA' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEntregar(solicitud)}
                              title="Entregar equipo"
                              className="text-blue-600 hover:text-blue-700"
                              disabled={isProcessing}
                            >
                              <Package className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Detail Modal */}
      <SolicitudDetailModal
        solicitud={selectedSolicitud}
        isOpen={isDetailModalOpen}
        onClose={handleCloseDetailModal}
        onAction={handleActionFromModal}
        isProcessing={isProcessing}
      />
    </div>
  )
}
