'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  CalendarIcon,
  Search,
  Check,
  ChevronDown,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  Package,
  Clock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import type { Equipo, Solicitud } from '@/types';
import { useAuthHeaders } from '@/hooks/use-auth-fetch';

const MAX_ACTIVE_LOANS = 8;

interface NuevaSolicitudFormProps {
  preselectedEquipo?: Equipo | null;
  onSuccess: () => void;
  onCancel: () => void;
}

interface AvailabilityResult {
  available: boolean;
  reason?: string;
  conflicts?: Array<{
    codigo: string;
    fechaInicio: string;
    fechaFin: string;
    estado: string;
  }>;
}

export function NuevaSolicitudForm({
  preselectedEquipo,
  onSuccess,
  onCancel,
}: NuevaSolicitudFormProps) {
  const { getHeaders } = useAuthHeaders();
  // Form state
  const [selectedEquipo, setSelectedEquipo] = useState<Equipo | null>(preselectedEquipo || null);
  const [fechaInicio, setFechaInicio] = useState<Date | undefined>();
  const [fechaFin, setFechaFin] = useState<Date | undefined>();
  const [motivo, setMotivo] = useState('');
  const [observaciones, setObservaciones] = useState('');

  // Data state
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [activeSolicitudes, setActiveSolicitudes] = useState<Solicitud[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Availability state
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [availability, setAvailability] = useState<AvailabilityResult | null>(null);

  // UI state
  const [equipoSearchOpen, setEquipoSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [createdSolicitudCodigo, setCreatedSolicitudCodigo] = useState('');

  const activeLoansCount = activeSolicitudes.length;
  const isAtLimit = activeLoansCount >= MAX_ACTIVE_LOANS;

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);

      try {
        // Fetch available equipos
        const equiposResponse = await fetch('/api/equipos?estado=DISPONIBLE', { headers: getHeaders() });
        if (equiposResponse.ok) {
          const equiposData = await equiposResponse.json();
          setEquipos(equiposData.data || []);
        }

        // Fetch active solicitudes for the user
        const solicitudesResponse = await fetch('/api/solicitudes', { headers: getHeaders() });
        if (solicitudesResponse.ok) {
          const result = await solicitudesResponse.json();
          // Handle both direct array and wrapped response formats
          const solicitudesData: Solicitud[] = Array.isArray(result) ? result : (result.data || []);
          const active = solicitudesData.filter((s) =>
            ['PENDIENTE', 'APROBADA', 'ENTREGADO'].includes(s.estado)
          );
          setActiveSolicitudes(active);
        }
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Error al cargar los datos',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Check availability when equipo and dates are selected
  useEffect(() => {
    const checkAvailability = async () => {
      if (!selectedEquipo || !fechaInicio || !fechaFin) {
        setAvailability(null);
        return;
      }

      setIsCheckingAvailability(true);

      try {
        const params = new URLSearchParams({
          equipoId: selectedEquipo.id,
          fechaInicio: fechaInicio.toISOString(),
          fechaFin: fechaFin.toISOString(),
        });

        const response = await fetch(`/api/equipos/disponibilidad?${params}`, { headers: getHeaders() });
        const data = await response.json();

        if (data.success) {
          setAvailability(data.data);
        }
      } catch (error) {
        console.error('Error checking availability:', error);
      } finally {
        setIsCheckingAvailability(false);
      }
    };

    // Debounce the availability check
    const timer = setTimeout(checkAvailability, 300);
    return () => clearTimeout(timer);
  }, [selectedEquipo, fechaInicio, fechaFin]);

  // Filter equipos by search
  const filteredEquipos = equipos.filter((equipo) => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      equipo.nombre.toLowerCase().includes(search) ||
      equipo.codigo.toLowerCase().includes(search) ||
      equipo.categoria.toLowerCase().includes(search)
    );
  });

  // Validate form
  const isFormValid = () => {
    return (
      selectedEquipo &&
      fechaInicio &&
      fechaFin &&
      motivo.trim().length >= 10 &&
      !isAtLimit &&
      availability?.available
    );
  };

  // Handle form submission
  const handleSubmit = async () => {
    if (!isFormValid()) return;

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/solicitudes', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          equipoId: selectedEquipo!.id,
          fechaInicio: fechaInicio!.toISOString(),
          fechaFin: fechaFin!.toISOString(),
          motivo: motivo.trim(),
          observaciones: observaciones.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al crear la solicitud');
      }

      // Show success dialog
      setCreatedSolicitudCodigo(data.codigo);
      setSuccessDialogOpen(true);
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Error al crear la solicitud',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle success dialog close
  const handleSuccessClose = () => {
    setSuccessDialogOpen(false);
    onSuccess();
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Nueva Solicitud de Préstamo</CardTitle>
          <CardDescription>
            Completa el formulario para solicitar un equipo audiovisual
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Active Loans Warning */}
          {isAtLimit ? (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Límite de préstamos alcanzado</AlertTitle>
              <AlertDescription>
                Tienes {activeLoansCount} préstamos activos. Debes devolver o cancelar uno antes de solicitar otro.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert>
              <Package className="h-4 w-4" />
              <AlertTitle>Préstamos activos: {activeLoansCount} / {MAX_ACTIVE_LOANS}</AlertTitle>
              <AlertDescription>
                Puedes tener hasta {MAX_ACTIVE_LOANS} préstamos activos simultáneamente.
              </AlertDescription>
            </Alert>
          )}

          {/* Equipment Selector */}
          <div className="space-y-2">
            <Label htmlFor="equipo">Equipo *</Label>
            <Popover open={equipoSearchOpen} onOpenChange={setEquipoSearchOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className="w-full justify-between"
                  disabled={isAtLimit || !!preselectedEquipo}
                >
                  {selectedEquipo ? (
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {selectedEquipo.categoria}
                      </Badge>
                      <span>{selectedEquipo.nombre}</span>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">Selecciona un equipo...</span>
                  )}
                  <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full p-0" align="start">
                <Command shouldFilter={false}>
                  <CommandInput
                    placeholder="Buscar equipo..."
                    value={searchTerm}
                    onValueChange={setSearchTerm}
                  />
                  <CommandList>
                    <CommandEmpty>No se encontraron equipos.</CommandEmpty>
                    <CommandGroup>
                      {filteredEquipos.slice(0, 10).map((equipo) => (
                        <CommandItem
                          key={equipo.id}
                          value={equipo.id}
                          onSelect={() => {
                            setSelectedEquipo(equipo);
                            setEquipoSearchOpen(false);
                            setSearchTerm('');
                          }}
                        >
                          <Check
                            className={cn(
                              'mr-2 h-4 w-4',
                              selectedEquipo?.id === equipo.id ? 'opacity-100' : 'opacity-0'
                            )}
                          />
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="text-xs">
                              {equipo.categoria}
                            </Badge>
                            <span>{equipo.nombre}</span>
                            <span className="text-xs text-muted-foreground">
                              ({equipo.codigo})
                            </span>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Date Pickers */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Fecha de Inicio *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !fechaInicio && 'text-muted-foreground'
                    )}
                    disabled={isAtLimit}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {fechaInicio ? format(fechaInicio, 'PPP', { locale: es }) : 'Seleccionar fecha'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={fechaInicio}
                    onSelect={(date) => {
                      setFechaInicio(date);
                      // If fechaFin is before fechaInicio, reset it
                      if (fechaFin && date && fechaFin < date) {
                        setFechaFin(undefined);
                      }
                    }}
                    disabled={(date) => date < new Date() || isAtLimit}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Fecha de Fin *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !fechaFin && 'text-muted-foreground'
                    )}
                    disabled={isAtLimit || !fechaInicio}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {fechaFin ? format(fechaFin, 'PPP', { locale: es }) : 'Seleccionar fecha'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={fechaFin}
                    onSelect={setFechaFin}
                    disabled={(date) =>
                      date < new Date() ||
                      (fechaInicio ? date < fechaInicio : false) ||
                      isAtLimit
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Availability Status */}
          {isCheckingAvailability && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">Verificando disponibilidad...</span>
            </div>
          )}

          {availability && !isCheckingAvailability && (
            <Alert variant={availability.available ? 'default' : 'destructive'}>
              {availability.available ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              <AlertTitle>
                {availability.available ? 'Equipo disponible' : 'Equipo no disponible'}
              </AlertTitle>
              <AlertDescription>
                {availability.available ? (
                  <span>El equipo está disponible para las fechas seleccionadas.</span>
                ) : (
                  <span>
                    {availability.reason || 'El equipo no está disponible para las fechas seleccionadas.'}
                    {availability.conflicts && availability.conflicts.length > 0 && (
                      <div className="mt-2 text-sm">
                        <p className="font-medium">Conflictos:</p>
                        <ul className="list-disc list-inside">
                          {availability.conflicts.slice(0, 3).map((conflict) => (
                            <li key={conflict.codigo}>
                              {conflict.codigo} - {format(new Date(conflict.fechaInicio), 'dd/MM/yyyy', { locale: es })} a {format(new Date(conflict.fechaFin), 'dd/MM/yyyy', { locale: es })}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </span>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Motivo */}
          <div className="space-y-2">
            <Label htmlFor="motivo">Motivo de la solicitud *</Label>
            <Textarea
              id="motivo"
              placeholder="Describe el motivo de tu solicitud (mínimo 10 caracteres)"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              disabled={isAtLimit}
              rows={3}
            />
            <p className="text-xs text-muted-foreground">
              {motivo.length}/10 caracteres mínimos
            </p>
          </div>

          {/* Observaciones */}
          <div className="space-y-2">
            <Label htmlFor="observaciones">Observaciones (opcional)</Label>
            <Textarea
              id="observaciones"
              placeholder="Información adicional relevante..."
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              disabled={isAtLimit}
              rows={2}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={onCancel} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!isFormValid() || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Check className="mr-2 h-4 w-4" />
                  Enviar Solicitud
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Success Dialog */}
      <AlertDialog open={successDialogOpen} onOpenChange={setSuccessDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Solicitud Creada Exitosamente
            </AlertDialogTitle>
            <AlertDialogDescription>
              <span>Tu solicitud ha sido registrada con el código:</span>
              <span className="block font-mono font-bold text-lg mt-2 p-2 bg-muted rounded">
                {createdSolicitudCodigo}
              </span>
              <span className="block mt-4 text-sm text-muted-foreground">
                Recibirás una notificación cuando tu solicitud sea procesada.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={handleSuccessClose}>
              Aceptar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
