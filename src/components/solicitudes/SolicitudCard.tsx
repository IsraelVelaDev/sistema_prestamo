"use client";

import * as React from "react";
import {
  Calendar,
  Clock,
  FileText,
  User,
  Package,
  CheckCircle,
  XCircle,
  AlertCircle,
  MoreHorizontal,
  Eye,
  Check,
  X,
  RotateCcw,
  Send,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SolicitudStatusBadge } from "@/components/ui/status-badge";
import type { Solicitud, SolicitudWithRelations, SolicitudStatus } from "@/types";
import { isAdmin, useUser } from "@/stores/auth-store";

// ==========================================
// Types
// ==========================================

interface SolicitudCardProps {
  solicitud: Solicitud | SolicitudWithRelations;
  onApprove?: (solicitud: Solicitud) => void;
  onReject?: (solicitud: Solicitud) => void;
  onDeliver?: (solicitud: Solicitud) => void;
  onCancel?: (solicitud: Solicitud) => void;
  onView?: (solicitud: Solicitud) => void;
  showActions?: boolean;
}

// ==========================================
// Helper Functions
// ==========================================

function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("es-ES", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getDateRange(fechaInicio: Date | string, fechaFin: Date | string): string {
  return `${formatDate(fechaInicio)} - ${formatDate(fechaFin)}`;
}

function isOverdue(solicitud: Solicitud): boolean {
  if (solicitud.estado !== "ENTREGADO" && solicitud.estado !== "APROBADA") return false;
  const today = new Date();
  const fechaFin = new Date(solicitud.fechaFin);
  return today > fechaFin;
}

function getDaysRemaining(solicitud: Solicitud): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const fechaFin = new Date(solicitud.fechaFin);
  fechaFin.setHours(0, 0, 0, 0);
  const diffTime = fechaFin.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// ==========================================
// Solicitud Card Component
// ==========================================

export function SolicitudCard({
  solicitud,
  onApprove,
  onReject,
  onDeliver,
  onCancel,
  onView,
  showActions = true,
}: SolicitudCardProps) {
  const user = useUser();
  const canApprove = isAdmin(user);
  const canCancel = isAdmin(user) || solicitud.usuarioId === user?.id;

  const isExtended = (solicitud as SolicitudWithRelations).equipo !== undefined;
  const extendedSolicitud = solicitud as SolicitudWithRelations;

  const overdue = isOverdue(solicitud);
  const daysRemaining = getDaysRemaining(solicitud);

  const handleApprove = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onApprove?.(solicitud);
  };

  const handleReject = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onReject?.(solicitud);
  };

  const handleDeliver = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onDeliver?.(solicitud);
  };

  const handleCancel = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onCancel?.(solicitud);
  };

  const handleView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onView?.(solicitud);
  };

  const canShowApproveButton =
    canApprove && solicitud.estado === "PENDIENTE";
  const canShowDeliverButton =
    canApprove && solicitud.estado === "APROBADA";
  const canShowCancelButton =
    canCancel &&
    (solicitud.estado === "PENDIENTE" ||
      (isAdmin(user) && solicitud.estado === "APROBADA"));

  return (
    <Card
      className={`group relative overflow-hidden transition-all hover:shadow-md ${
        overdue ? "border-red-300 bg-red-50/30" : ""
      }`}
    >
      {/* Status Badge */}
      <div className="absolute right-3 top-3 z-10">
        <SolicitudStatusBadge status={solicitud.estado as SolicitudStatus} />
      </div>

      {/* Overdue Warning */}
      {overdue && (
        <div className="bg-red-500 px-3 py-1 text-center text-xs text-white">
          <AlertCircle className="mr-1 inline h-3 w-3" />
          Préstamo vencido
        </div>
      )}

      <CardHeader className="pb-2">
        <div className="flex items-start gap-3 pr-20">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <FileText className="h-6 w-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <CardTitle className="line-clamp-1 text-base">
              {solicitud.codigo}
            </CardTitle>
            <CardDescription className="line-clamp-1">
              Solicitado el {formatDate(solicitud.createdAt)}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pb-3">
        <div className="space-y-2 text-sm">
          {/* Equipment */}
          {isExtended && extendedSolicitud.equipo && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Package className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {extendedSolicitud.equipo.nombre} ({extendedSolicitud.equipo.codigo})
              </span>
            </div>
          )}

          {/* User (Admin view) */}
          {isExtended && extendedSolicitud.usuario && isAdmin(user) && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <User className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {extendedSolicitud.usuario.nombre} {extendedSolicitud.usuario.apellido}
              </span>
            </div>
          )}

          {/* Date Range */}
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="h-4 w-4 shrink-0" />
            <span>{getDateRange(solicitud.fechaInicio, solicitud.fechaFin)}</span>
          </div>

          {/* Days Remaining (for active loans) */}
          {(solicitud.estado === "APROBADA" || solicitud.estado === "ENTREGADO") && (
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span
                className={`font-medium ${
                  daysRemaining <= 1
                    ? "text-red-600"
                    : daysRemaining <= 3
                    ? "text-amber-600"
                    : "text-muted-foreground"
                }`}
              >
                {daysRemaining > 0
                  ? `${daysRemaining} día${daysRemaining !== 1 ? "s" : ""} restante${daysRemaining !== 1 ? "s" : ""}`
                  : "Vencido"}
              </span>
            </div>
          )}

          {/* Motivo */}
          <p className="line-clamp-2 text-muted-foreground">{solicitud.motivo}</p>

          {/* Rejection Reason */}
          {solicitud.estado === "RECHAZADA" && solicitud.motivoRechazo && (
            <div className="rounded-md bg-red-50 p-2 text-xs text-red-700">
              <strong>Motivo de rechazo:</strong> {solicitud.motivoRechazo}
            </div>
          )}
        </div>
      </CardContent>

      {/* Actions */}
      {showActions && (
        <CardFooter className="flex-wrap gap-2 border-t pt-3">
          {/* Primary Actions */}
          {canShowApproveButton && (
            <>
              <Button
                variant="default"
                size="sm"
                onClick={handleApprove}
                className="gap-1"
              >
                <Check className="h-4 w-4" />
                Aprobar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleReject}
                className="gap-1 text-red-600 hover:bg-red-50"
              >
                <X className="h-4 w-4" />
                Rechazar
              </Button>
            </>
          )}

          {canShowDeliverButton && (
            <Button
              variant="default"
              size="sm"
              onClick={handleDeliver}
              className="gap-1"
            >
              <Send className="h-4 w-4" />
              Entregar
            </Button>
          )}

          {canShowCancelButton && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleCancel}
              className="gap-1 text-red-600 hover:bg-red-50"
            >
              <X className="h-4 w-4" />
              Cancelar
            </Button>
          )}

          {/* View & More Actions */}
          {!canShowApproveButton && !canShowDeliverButton && !canShowCancelButton && (
            <Button variant="outline" size="sm" onClick={handleView} className="gap-1">
              <Eye className="h-4 w-4" />
              Ver detalles
            </Button>
          )}

          {/* Dropdown Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="ml-auto h-8 w-8">
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Más opciones</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleView}>
                <Eye className="mr-2 h-4 w-4" />
                Ver detalles
              </DropdownMenuItem>
              {canShowApproveButton && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleApprove}>
                    <Check className="mr-2 h-4 w-4" />
                    Aprobar
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleReject} className="text-red-600">
                    <X className="mr-2 h-4 w-4" />
                    Rechazar
                  </DropdownMenuItem>
                </>
              )}
              {canShowDeliverButton && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleDeliver}>
                    <Send className="mr-2 h-4 w-4" />
                    Marcar como entregado
                  </DropdownMenuItem>
                </>
              )}
              {canShowCancelButton && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleCancel} className="text-red-600">
                    <X className="mr-2 h-4 w-4" />
                    Cancelar solicitud
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </CardFooter>
      )}
    </Card>
  );
}

// ==========================================
// Compact Card Variant
// ==========================================

export function SolicitudCardCompact({
  solicitud,
  onClick,
}: {
  solicitud: Solicitud | SolicitudWithRelations;
  onClick?: (solicitud: Solicitud) => void;
}) {
  return (
    <div
      className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors hover:border-primary/50 hover:bg-accent"
      onClick={() => onClick?.(solicitud)}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
        <FileText className="h-5 w-5 text-primary" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-sm">{solicitud.codigo}</p>
        <p className="truncate text-xs text-muted-foreground">
          {getDateRange(solicitud.fechaInicio, solicitud.fechaFin)}
        </p>
      </div>
      <SolicitudStatusBadge status={solicitud.estado as SolicitudStatus} />
    </div>
  );
}

// ==========================================
// Skeleton Card
// ==========================================

export function SolicitudCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex items-start gap-3">
          <div className="h-12 w-12 animate-pulse rounded-lg bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="pb-3">
        <div className="space-y-2">
          <div className="h-3 w-full animate-pulse rounded bg-muted" />
          <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
        </div>
      </CardContent>
      <CardFooter className="border-t pt-3">
        <div className="flex gap-2">
          <div className="h-8 w-20 animate-pulse rounded bg-muted" />
          <div className="h-8 w-20 animate-pulse rounded bg-muted" />
        </div>
      </CardFooter>
    </Card>
  );
}
