'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Check,
  X,
  Package,
  Clock,
  CheckCircle,
  XCircle,
  Calendar,
  User,
  Monitor,
  FileText,
  MessageSquare
} from 'lucide-react'
import type { SolicitudWithRelations, SolicitudStatus } from '@/types'

interface SolicitudDetailModalProps {
  solicitud: SolicitudWithRelations | null
  isOpen: boolean
  onClose: () => void
  onAction: (action: string, data?: { motivoRechazo?: string }) => void
  isProcessing: boolean
}

const ESTADOS_SOLICITUD: Record<SolicitudStatus, string> = {
  'PENDIENTE': 'Pendiente',
  'APROBADA': 'Aprobada',
  'RECHAZADA': 'Rechazada',
  'ENTREGADO': 'Entregado',
  'DEVUELTO': 'Devuelto',
  'CANCELADA': 'Cancelada',
}

export function SolicitudDetailModal({
  solicitud,
  isOpen,
  onClose,
  onAction,
  isProcessing
}: SolicitudDetailModalProps) {
  const [motivoRechazo, setMotivoRechazo] = useState('')
  const [showRechazarForm, setShowRechazarForm] = useState(false)

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatDateShort = (date: Date | string) => {
    return new Date(date).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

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

  const handleRechazar = () => {
    if (!motivoRechazo.trim()) {
      return
    }
    onAction('rechazar', { motivoRechazo })
    setMotivoRechazo('')
    setShowRechazarForm(false)
  }

  const handleClose = () => {
    setMotivoRechazo('')
    setShowRechazarForm(false)
    onClose()
  }

  if (!solicitud) return null

  // Build status history
  const statusHistory = [
    { status: 'PENDIENTE', date: solicitud.createdAt, label: 'Solicitud creada' }
  ]
  
  if (solicitud.fechaAprobacion && ['APROBADA', 'ENTREGADO', 'DEVUELTO'].includes(solicitud.estado)) {
    statusHistory.push({
      status: 'APROBADA',
      date: solicitud.fechaAprobacion,
      label: 'Solicitud aprobada',
      user: solicitud.aprobadoPor
    })
  }
  
  if (solicitud.estado === 'RECHAZADA') {
    statusHistory.push({
      status: 'RECHAZADA',
      date: solicitud.updatedAt,
      label: 'Solicitud rechazada'
    })
  }
  
  if (solicitud.estado === 'ENTREGADO' || solicitud.estado === 'DEVUELTO') {
    statusHistory.push({
      status: 'ENTREGADO',
      date: solicitud.updatedAt,
      label: 'Equipo entregado'
    })
  }
  
  if (solicitud.estado === 'DEVUELTO' && solicitud.fechaDevolucion) {
    statusHistory.push({
      status: 'DEVUELTO',
      date: solicitud.fechaDevolucion,
      label: 'Equipo devuelto'
    })
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Detalle de Solicitud
          </DialogTitle>
          <DialogDescription>
            Código: <span className="font-mono font-medium">{solicitud.codigo}</span>
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-6">
            {/* Estado actual */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Estado actual:</span>
              <Badge variant={getEstadoBadgeVariant(solicitud.estado)}>
                {ESTADOS_SOLICITUD[solicitud.estado]}
              </Badge>
            </div>

            {/* Información del solicitante */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold flex items-center gap-2">
                <User className="h-4 w-4" />
                Información del Solicitante
              </h4>
              <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-muted/50">
                <div>
                  <p className="text-xs text-muted-foreground">Nombre</p>
                  <p className="font-medium">
                    {solicitud.usuario?.nombre} {solicitud.usuario?.apellido}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="font-medium">{solicitud.usuario?.email}</p>
                </div>
                {solicitud.usuario?.telefono && (
                  <div>
                    <p className="text-xs text-muted-foreground">Teléfono</p>
                    <p className="font-medium">{solicitud.usuario.telefono}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Información del equipo */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold flex items-center gap-2">
                <Monitor className="h-4 w-4" />
                Información del Equipo
              </h4>
              <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-muted/50">
                <div>
                  <p className="text-xs text-muted-foreground">Código</p>
                  <p className="font-medium font-mono">{solicitud.equipo?.codigo}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Nombre</p>
                  <p className="font-medium">{solicitud.equipo?.nombre}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Categoría</p>
                  <p className="font-medium">{solicitud.equipo?.categoria}</p>
                </div>
                {solicitud.equipo?.ubicacion && (
                  <div>
                    <p className="text-xs text-muted-foreground">Ubicación</p>
                    <p className="font-medium">{solicitud.equipo.ubicacion}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Información del préstamo */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Información del Préstamo
              </h4>
              <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-muted/50">
                <div>
                  <p className="text-xs text-muted-foreground">Fecha de Inicio</p>
                  <p className="font-medium">{formatDateShort(solicitud.fechaInicio)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Fecha de Devolución</p>
                  <p className="font-medium">{formatDateShort(solicitud.fechaFin)}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-muted-foreground">Motivo</p>
                  <p className="font-medium">{solicitud.motivo}</p>
                </div>
                {solicitud.observaciones && (
                  <div className="col-span-2">
                    <p className="text-xs text-muted-foreground">Observaciones</p>
                    <p className="font-medium">{solicitud.observaciones}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Motivo de rechazo si existe */}
            {solicitud.motivoRechazo && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold flex items-center gap-2 text-destructive">
                  <XCircle className="h-4 w-4" />
                  Motivo de Rechazo
                </h4>
                <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                  <p className="text-sm">{solicitud.motivoRechazo}</p>
                </div>
              </div>
            )}

            {/* Historial de estados */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Historial de Estados
              </h4>
              <div className="space-y-2">
                {statusHistory.map((item, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    {item.status === 'PENDIENTE' && <Clock className="h-4 w-4 mt-0.5 text-yellow-600" />}
                    {item.status === 'APROBADA' && <CheckCircle className="h-4 w-4 mt-0.5 text-green-600" />}
                    {item.status === 'RECHAZADA' && <XCircle className="h-4 w-4 mt-0.5 text-red-600" />}
                    {item.status === 'ENTREGADO' && <Package className="h-4 w-4 mt-0.5 text-blue-600" />}
                    {item.status === 'DEVUELTO' && <CheckCircle className="h-4 w-4 mt-0.5 text-gray-600" />}
                    <div className="flex-1">
                      <p className="text-sm font-medium">{item.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(item.date)}
                        {item.user && ` - por ${item.user.nombre} ${item.user.apellido}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Formulario de rechazo */}
            {showRechazarForm && solicitud.estado === 'PENDIENTE' && (
              <div className="space-y-3">
                <Separator />
                <h4 className="text-sm font-semibold flex items-center gap-2 text-destructive">
                  <MessageSquare className="h-4 w-4" />
                  Motivo de Rechazo
                </h4>
                <div className="space-y-2">
                  <Label htmlFor="motivoRechazo">Motivo *</Label>
                  <Textarea
                    id="motivoRechazo"
                    value={motivoRechazo}
                    onChange={(e) => setMotivoRechazo(e.target.value)}
                    placeholder="Indique el motivo del rechazo..."
                    rows={3}
                  />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Acciones */}
        <DialogFooter className="flex-col gap-2 sm:flex-row">
          {solicitud.estado === 'PENDIENTE' && !showRechazarForm && (
            <>
              <Button
                variant="outline"
                onClick={() => setShowRechazarForm(true)}
                className="w-full sm:w-auto"
                disabled={isProcessing}
              >
                <X className="h-4 w-4 mr-2" />
                Rechazar
              </Button>
              <Button
                onClick={() => onAction('aprobar')}
                className="w-full sm:w-auto"
                disabled={isProcessing}
              >
                <Check className="h-4 w-4 mr-2" />
                Aprobar
              </Button>
            </>
          )}
          {solicitud.estado === 'PENDIENTE' && showRechazarForm && (
            <>
              <Button
                variant="outline"
                onClick={() => setShowRechazarForm(false)}
                className="w-full sm:w-auto"
                disabled={isProcessing}
              >
                Cancelar
              </Button>
              <Button
                variant="destructive"
                onClick={handleRechazar}
                className="w-full sm:w-auto"
                disabled={isProcessing || !motivoRechazo.trim()}
              >
                <X className="h-4 w-4 mr-2" />
                Confirmar Rechazo
              </Button>
            </>
          )}
          {solicitud.estado === 'APROBADA' && (
            <Button
              onClick={() => onAction('entregar')}
              className="w-full sm:w-auto"
              disabled={isProcessing}
            >
              <Package className="h-4 w-4 mr-2" />
              Registrar Entrega
            </Button>
          )}
          {solicitud.estado !== 'PENDIENTE' && solicitud.estado !== 'APROBADA' && (
            <Button variant="outline" onClick={handleClose} className="w-full sm:w-auto">
              Cerrar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
