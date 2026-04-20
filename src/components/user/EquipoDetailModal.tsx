'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Package,
  Tag,
  MapPin,
  Wrench,
  Hash,
  FileText,
  CheckCircle,
} from 'lucide-react';
import type { Equipo } from '@/types';

interface EquipoDetailModalProps {
  equipo: Equipo | null;
  open: boolean;
  onClose: () => void;
  onRequestEquipment: (equipo: Equipo) => void;
}

export function EquipoDetailModal({
  equipo,
  open,
  onClose,
  onRequestEquipment,
}: EquipoDetailModalProps) {
  if (!equipo) return null;

  const isAvailable = equipo.estado === 'DISPONIBLE';

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-start justify-between gap-2">
            <div>
              <DialogTitle className="text-xl">{equipo.nombre}</DialogTitle>
              <DialogDescription className="font-mono text-sm mt-1">
                {equipo.codigo}
              </DialogDescription>
            </div>
            <Badge
              variant={isAvailable ? 'default' : 'destructive'}
              className={isAvailable ? 'bg-green-600' : ''}
            >
              {isAvailable ? 'Disponible' : 'No Disponible'}
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Categoría</p>
                <p className="font-medium">{equipo.categoria}</p>
              </div>
            </div>
            {equipo.ubicacion && (
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Ubicación</p>
                  <p className="font-medium">{equipo.ubicacion}</p>
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* Technical Details */}
          <div className="space-y-3">
            <h4 className="font-medium text-sm flex items-center gap-2">
              <Wrench className="h-4 w-4" />
              Detalles Técnicos
            </h4>
            <div className="grid grid-cols-2 gap-3">
              {equipo.marca && (
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Marca</p>
                    <p className="text-sm">{equipo.marca}</p>
                  </div>
                </div>
              )}
              {equipo.modelo && (
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Modelo</p>
                    <p className="text-sm">{equipo.modelo}</p>
                  </div>
                </div>
              )}
              {equipo.numeroSerie && (
                <div className="flex items-center gap-2 col-span-2">
                  <Hash className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Número de Serie</p>
                    <p className="text-sm font-mono">{equipo.numeroSerie}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {equipo.descripcion && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Descripción
                </h4>
                <p className="text-sm text-muted-foreground">
                  {equipo.descripcion}
                </p>
              </div>
            </>
          )}

          {/* Observations */}
          {equipo.observaciones && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Observaciones
                </h4>
                <p className="text-sm text-muted-foreground bg-muted p-3 rounded-lg">
                  {equipo.observaciones}
                </p>
              </div>
            </>
          )}

          <Separator />

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={onClose}>
              Cerrar
            </Button>
            {isAvailable && (
              <Button
                className="flex-1"
                onClick={() => {
                  onClose();
                  onRequestEquipment(equipo);
                }}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Solicitar Este Equipo
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
