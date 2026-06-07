'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Clock,
  CheckCircle2,
  XCircle,
  Package,
  RotateCcw,
  X,
  AlertTriangle,
  Loader2,
  CalendarDays,
  FileText,
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { Solicitud, SolicitudStatus } from '@/types';
import { useAuthHeaders } from '@/hooks/use-auth-fetch';

interface MisSolicitudesListProps {
  refreshKey?: number;
}

const getStatusIcon = (status: SolicitudStatus) => {
  switch (status) {
    case 'PENDIENTE':
      return <Clock className="h-4 w-4" />;
    case 'APROBADA':
      return <CheckCircle2 className="h-4 w-4" />;
    case 'RECHAZADA':
      return <XCircle className="h-4 w-4" />;
    case 'ENTREGADO':
      return <Package className="h-4 w-4" />;
    case 'DEVUELTO':
      return <RotateCcw className="h-4 w-4" />;
    case 'CANCELADA':
      return <X className="h-4 w-4" />;
    default:
      return null;
  }
};

const getStatusBadgeVariant = (status: SolicitudStatus): 'default' | 'secondary' | 'destructive' | 'outline' => {
  switch (status) {
    case 'PENDIENTE':
      return 'outline';
    case 'APROBADA':
      return 'default';
    case 'RECHAZADA':
      return 'destructive';
    case 'ENTREGADO':
      return 'default';
    case 'DEVUELTO':
      return 'secondary';
    case 'CANCELADA':
      return 'secondary';
    default:
      return 'secondary';
  }
};

const getStatusColor = (status: SolicitudStatus) => {
  switch (status) {
    case 'PENDIENTE':
      return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    case 'APROBADA':
      return 'text-green-600 bg-green-50 border-green-200';
    case 'RECHAZADA':
      return 'text-red-600 bg-red-50 border-red-200';
    case 'ENTREGADO':
      return 'text-blue-600 bg-blue-50 border-blue-200';
    case 'DEVUELTO':
      return 'text-gray-600 bg-gray-50 border-gray-200';
    case 'CANCELADA':
      return 'text-gray-500 bg-gray-50 border-gray-200';
    default:
      return '';
  }
};

const getStatusLabel = (status: SolicitudStatus) => {
  const labels: Record<SolicitudStatus, string> = {
    PENDIENTE: 'Pendiente',
    APROBADA: 'Aprobada',
    RECHAZADA: 'Rechazada',
    ENTREGADO: 'Entregado',
    DEVUELTO: 'Devuelto',
    CANCELADA: 'Cancelada',
  };
  return labels[status] || status;
};

export function MisSolicitudesList({ refreshKey }: MisSolicitudesListProps) {
  const { getHeaders } = useAuthHeaders();
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [solicitudToCancel, setSolicitudToCancel] = useState<Solicitud | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchSolicitudes = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/solicitudes', { headers: getHeaders() });

      if (!response.ok) {
        throw new Error('Error al obtener solicitudes');
      }

      const result = await response.json();
      // Handle both direct array and wrapped response formats
      const data: Solicitud[] = Array.isArray(result) ? result : (result.data || []);
      setSolicitudes(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSolicitudes();
  }, [refreshKey]);

  // Filter solicitudes
  const filteredSolicitudes = solicitudes.filter((solicitud) => {
    if (statusFilter === 'all') return true;
    return solicitud.estado === statusFilter;
  });

  // Handle cancel
  const handleCancelClick = (solicitud: Solicitud) => {
    setSolicitudToCancel(solicitud);
    setCancelDialogOpen(true);
  };

  const handleConfirmCancel = async () => {
    if (!solicitudToCancel) return;

    setIsCancelling(true);

    try {
      const response = await fetch(`/api/solicitudes/${solicitudToCancel.id}/cancelar`, {
        method: 'POST',
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al cancelar la solicitud');
      }

      toast({
        title: 'Solicitud cancelada',
        description: `La solicitud ${solicitudToCancel.codigo} ha sido cancelada.`,
      });

      // Refresh the list
      await fetchSolicitudes();
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Error al cancelar la solicitud',
        variant: 'destructive',
      });
    } finally {
      setIsCancelling(false);
      setCancelDialogOpen(false);
      setSolicitudToCancel(null);
    }
  };

  const canCancel = (solicitud: Solicitud) => {
    return solicitud.estado === 'PENDIENTE';
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
          <p className="text-lg font-medium text-destructive">Error</p>
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button className="mt-4" onClick={fetchSolicitudes}>
            Reintentar
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle>Mis Solicitudes</CardTitle>
              <CardDescription>
                Historial de tus solicitudes de préstamo
              </CardDescription>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="Filtrar por estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="PENDIENTE">Pendientes</SelectItem>
                <SelectItem value="APROBADA">Aprobadas</SelectItem>
                <SelectItem value="RECHAZADA">Rechazadas</SelectItem>
                <SelectItem value="ENTREGADO">Entregados</SelectItem>
                <SelectItem value="DEVUELTO">Devueltos</SelectItem>
                <SelectItem value="CANCELADA">Canceladas</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {filteredSolicitudes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <p className="text-lg font-medium text-muted-foreground">
                No hay solicitudes
              </p>
              <p className="text-sm text-muted-foreground">
                {statusFilter === 'all'
                  ? 'Aún no has realizado ninguna solicitud'
                  : `No hay solicitudes con estado "${getStatusLabel(statusFilter as SolicitudStatus)}"`}
              </p>
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Equipo</TableHead>
                    <TableHead className="hidden md:table-cell">Fecha Inicio</TableHead>
                    <TableHead className="hidden md:table-cell">Fecha Fin</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSolicitudes.map((solicitud) => (
                    <TableRow key={solicitud.id}>
                      <TableCell className="font-mono font-medium">
                        {solicitud.codigo}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {solicitud.equipo?.nombre || 'Equipo no disponible'}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {solicitud.equipo?.codigo}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex items-center gap-1">
                          <CalendarDays className="h-3 w-3 text-muted-foreground" />
                          {format(new Date(solicitud.fechaInicio), 'dd/MM/yyyy', { locale: es })}
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex items-center gap-1">
                          <CalendarDays className="h-3 w-3 text-muted-foreground" />
                          {format(new Date(solicitud.fechaFin), 'dd/MM/yyyy', { locale: es })}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={getStatusBadgeVariant(solicitud.estado)}
                          className={cn(
                            'gap-1',
                            getStatusColor(solicitud.estado)
                          )}
                        >
                          {getStatusIcon(solicitud.estado)}
                          {getStatusLabel(solicitud.estado)}
                        </Badge>
                        {solicitud.estado === 'RECHAZADA' && solicitud.motivoRechazo && (
                          <p className="text-xs text-destructive mt-1 max-w-32 truncate" title={solicitud.motivoRechazo}>
                            {solicitud.motivoRechazo}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {canCancel(solicitud) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => handleCancelClick(solicitud)}
                          >
                            <X className="h-4 w-4 mr-1" />
                            Cancelar
                          </Button>
                        )}
                        {!canCancel(solicitud) && solicitud.estado === 'RECHAZADA' && solicitud.motivoRechazo && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground"
                            title={solicitud.motivoRechazo}
                            onClick={() => {
                              toast({
                                title: 'Motivo del rechazo',
                                description: solicitud.motivoRechazo,
                              });
                            }}
                          >
                            <FileText className="h-4 w-4 mr-1" />
                            Ver motivo
                          </Button>
                        )}
                        {!canCancel(solicitud) && solicitud.estado !== 'RECHAZADA' && (
                          <span className="text-xs text-muted-foreground">
                            Sin acciones
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Results count */}
          {filteredSolicitudes.length > 0 && (
            <p className="text-sm text-muted-foreground mt-4">
              Mostrando {filteredSolicitudes.length} de {solicitudes.length} solicitudes
            </p>
          )}
        </CardContent>
      </Card>

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cancelar solicitud?</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas cancelar la solicitud{' '}
              <span className="font-mono font-bold">{solicitudToCancel?.codigo}</span>?
              <br />
              Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCancelling}>No, mantener</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmCancel}
              disabled={isCancelling}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isCancelling ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Cancelando...
                </>
              ) : (
                'Sí, cancelar'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
