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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  RotateCcw,
  Package,
  CheckCircle,
  Clock,
  AlertCircle,
  Monitor,
  User
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import type { SolicitudWithRelations, Devolucion, ApiResponse } from '@/types'
import { useAuthHeaders } from '@/hooks/use-auth-fetch'

interface DevolucionesManagerProps {
  onRefresh?: () => void
}

const ESTADOS_EQUIPO = [
  { value: 'Bueno', label: 'Bueno', description: 'Equipo en perfecto estado' },
  { value: 'Regular', label: 'Regular', description: 'Equipo funcional con desgaste normal' },
  { value: 'Malo', label: 'Malo', description: 'Equipo con problemas de funcionamiento' },
  { value: 'Dañado', label: 'Dañado', description: 'Equipo con daños significativos' },
]

export function DevolucionesManager({ onRefresh }: DevolucionesManagerProps) {
  const { getHeaders } = useAuthHeaders()
  const { toast } = useToast()
  const [pendingReturns, setPendingReturns] = useState<SolicitudWithRelations[]>([])
  const [devoluciones, setDevoluciones] = useState<Devolucion[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('pendientes')

  // Modal states
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false)
  const [selectedSolicitud, setSelectedSolicitud] = useState<SolicitudWithRelations | null>(null)
  const [estadoEquipo, setEstadoEquipo] = useState('')
  const [observaciones, setObservaciones] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setIsLoading(true)
    try {
      // Fetch pending returns (ENTREGADO status)
      const solicitudesRes = await fetch('/api/solicitudes?estado=ENTREGADO', { headers: getHeaders() })
      const solicitudesData = await solicitudesRes.json()

      if (solicitudesData.success) {
        const solicitudes = solicitudesData.data?.data || solicitudesData.data || []
        setPendingReturns(solicitudes)
      }

      // Fetch completed returns
      const devolucionesRes = await fetch('/api/devoluciones', { headers: getHeaders() })
      const devolucionesData = await devolucionesRes.json()

      if (devolucionesData.devoluciones) {
        setDevoluciones(devolucionesData.devoluciones)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los datos',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  const formatDateTime = (date: Date | string) => {
    return new Date(date).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getDaysOverdue = (fechaFin: Date | string) => {
    const today = new Date()
    const dueDate = new Date(fechaFin)
    const diffTime = today.getTime() - dueDate.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  const handleOpenRegisterModal = (solicitud: SolicitudWithRelations) => {
    setSelectedSolicitud(solicitud)
    setEstadoEquipo('')
    setObservaciones('')
    setIsRegisterModalOpen(true)
  }

  const handleCloseRegisterModal = () => {
    setIsRegisterModalOpen(false)
    setSelectedSolicitud(null)
    setEstadoEquipo('')
    setObservaciones('')
  }

  const handleRegisterDevolucion = async () => {
    if (!selectedSolicitud || !estadoEquipo) {
      toast({
        title: 'Error',
        description: 'Debe seleccionar el estado del equipo',
        variant: 'destructive'
      })
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch('/api/devoluciones', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          solicitudId: selectedSolicitud.id,
          equipoId: selectedSolicitud.equipoId,
          estadoEquipo,
          observaciones: observaciones || undefined
        })
      })

      const data = await response.json()

      if (data.devolucion) {
        toast({
          title: 'Devolución registrada',
          description: 'La devolución ha sido registrada correctamente'
        })
        handleCloseRegisterModal()
        fetchData()
        onRefresh?.()
      } else {
        throw new Error(data.error || 'Error al registrar la devolución')
      }
    } catch (error) {
      console.error('Error registering devolucion:', error)
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'No se pudo registrar la devolución',
        variant: 'destructive'
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const getEstadoBadgeVariant = (estado: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (estado) {
      case 'Bueno': return 'default'
      case 'Regular': return 'secondary'
      case 'Malo': return 'outline'
      case 'Dañado': return 'destructive'
      default: return 'secondary'
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5" />
            Gestión de Devoluciones
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="pendientes" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Pendientes ({pendingReturns.length})
              </TabsTrigger>
              <TabsTrigger value="historial" className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Historial
              </TabsTrigger>
            </TabsList>

            {/* Pending Returns Tab */}
            <TabsContent value="pendientes" className="mt-6">
              {isLoading ? (
                <div className="p-8 text-center text-muted-foreground">
                  Cargando devoluciones pendientes...
                </div>
              ) : pendingReturns.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No hay devoluciones pendientes</p>
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Código</TableHead>
                        <TableHead>Solicitante</TableHead>
                        <TableHead>Equipo</TableHead>
                        <TableHead>Fecha Devolución</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead className="text-right">Acción</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingReturns.map((solicitud) => {
                        const daysOverdue = getDaysOverdue(solicitud.fechaFin)
                        const isOverdue = daysOverdue > 0
                        
                        return (
                          <TableRow key={solicitud.id}>
                            <TableCell className="font-mono text-sm">
                              {solicitud.codigo}
                            </TableCell>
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
                            <TableCell>
                              <div className="flex flex-col">
                                <span>{formatDate(solicitud.fechaFin)}</span>
                                {isOverdue && (
                                  <span className="text-xs text-destructive font-medium">
                                    {daysOverdue} día(s) de retraso
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              {isOverdue ? (
                                <Badge variant="destructive" className="flex items-center gap-1 w-fit">
                                  <AlertCircle className="h-3 w-3" />
                                  Atrasado
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="flex items-center gap-1 w-fit">
                                  <Clock className="h-3 w-3" />
                                  En tiempo
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                onClick={() => handleOpenRegisterModal(solicitud)}
                                size="sm"
                              >
                                <RotateCcw className="h-4 w-4 mr-2" />
                                Registrar Devolución
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </ScrollArea>
              )}
            </TabsContent>

            {/* History Tab */}
            <TabsContent value="historial" className="mt-6">
              {isLoading ? (
                <div className="p-8 text-center text-muted-foreground">
                  Cargando historial...
                </div>
              ) : devoluciones.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No hay devoluciones registradas</p>
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Solicitud</TableHead>
                        <TableHead>Solicitante</TableHead>
                        <TableHead>Equipo</TableHead>
                        <TableHead>Estado Equipo</TableHead>
                        <TableHead>Recibido por</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {devoluciones.map((devolucion) => (
                        <TableRow key={devolucion.id}>
                          <TableCell>
                            {formatDateTime(devolucion.fechaDevolucion)}
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {devolucion.solicitud?.codigo}
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">
                                {devolucion.solicitud?.usuario?.nombre} {devolucion.solicitud?.usuario?.apellido}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {devolucion.solicitud?.usuario?.email}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{devolucion.equipo?.nombre}</p>
                              <p className="text-xs text-muted-foreground">
                                {devolucion.equipo?.codigo}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getEstadoBadgeVariant(devolucion.estadoEquipo)}>
                              {devolucion.estadoEquipo}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">
                                {devolucion.recibidoPor?.nombre} {devolucion.recibidoPor?.apellido}
                              </p>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Register Return Modal */}
      <Dialog open={isRegisterModalOpen} onOpenChange={setIsRegisterModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RotateCcw className="h-5 w-5" />
              Registrar Devolución
            </DialogTitle>
            <DialogDescription>
              Registre la devolución del equipo
            </DialogDescription>
          </DialogHeader>

          {selectedSolicitud && (
            <div className="space-y-4">
              {/* Equipment Info */}
              <div className="p-4 rounded-lg bg-muted/50 space-y-3">
                <div className="flex items-center gap-3">
                  <Monitor className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{selectedSolicitud.equipo?.nombre}</p>
                    <p className="text-xs text-muted-foreground">
                      {selectedSolicitud.equipo?.codigo}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <User className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">
                      {selectedSolicitud.usuario?.nombre} {selectedSolicitud.usuario?.apellido}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedSolicitud.usuario?.email}
                    </p>
                  </div>
                </div>
              </div>

              {/* Form */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="estadoEquipo">Estado del Equipo *</Label>
                  <Select value={estadoEquipo} onValueChange={setEstadoEquipo}>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar estado" />
                    </SelectTrigger>
                    <SelectContent>
                      {ESTADOS_EQUIPO.map((estado) => (
                        <SelectItem key={estado.value} value={estado.value}>
                          <div className="flex flex-col">
                            <span>{estado.label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {estadoEquipo && (
                    <p className="text-xs text-muted-foreground">
                      {ESTADOS_EQUIPO.find(e => e.value === estadoEquipo)?.description}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="observaciones">Observaciones</Label>
                  <Textarea
                    id="observaciones"
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Notas adicionales sobre el estado del equipo..."
                    rows={3}
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={handleCloseRegisterModal}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleRegisterDevolucion}
              disabled={isSubmitting || !estadoEquipo}
            >
              {isSubmitting ? 'Registrando...' : 'Registrar Devolución'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
