"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { EquipoStatus, SolicitudStatus } from "@/types";

// ==========================================
// Badge Variants
// ==========================================

const statusBadgeVariants = cva(
  "inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        // Equipo states
        disponible: "bg-green-100 text-green-800 border border-green-200",
        prestado: "bg-amber-100 text-amber-800 border border-amber-200",
        mantenimiento: "bg-orange-100 text-orange-800 border border-orange-200",
        baja: "bg-gray-100 text-gray-800 border border-gray-200",
        // Solicitud states
        pendiente: "bg-yellow-100 text-yellow-800 border border-yellow-200",
        aprobada: "bg-blue-100 text-blue-800 border border-blue-200",
        rechazada: "bg-red-100 text-red-800 border border-red-200",
        entregado: "bg-purple-100 text-purple-800 border border-purple-200",
        devuelto: "bg-teal-100 text-teal-800 border border-teal-200",
        cancelada: "bg-gray-100 text-gray-600 border border-gray-200",
        // Generic states
        success: "bg-green-100 text-green-800 border border-green-200",
        warning: "bg-amber-100 text-amber-800 border border-amber-200",
        error: "bg-red-100 text-red-800 border border-red-200",
        info: "bg-blue-100 text-blue-800 border border-blue-200",
        default: "bg-gray-100 text-gray-800 border border-gray-200",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

// ==========================================
// Status Badge Component
// ==========================================

export interface StatusBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof statusBadgeVariants> {
  status?: EquipoStatus | SolicitudStatus | string;
}

// ==========================================
// Helper Functions
// ==========================================

export function getEquipoStatusVariant(
  status: EquipoStatus
): VariantProps<typeof statusBadgeVariants>["variant"] {
  const variants: Record<EquipoStatus, VariantProps<typeof statusBadgeVariants>["variant"]> = {
    [EquipoStatus.DISPONIBLE]: "disponible",
    [EquipoStatus.PRESTADO]: "prestado",
    [EquipoStatus.MANTENIMIENTO]: "mantenimiento",
    [EquipoStatus.BAJA]: "baja",
  };
  return variants[status] || "default";
}

export function getSolicitudStatusVariant(
  status: SolicitudStatus
): VariantProps<typeof statusBadgeVariants>["variant"] {
  const variants: Record<SolicitudStatus, VariantProps<typeof statusBadgeVariants>["variant"]> = {
    [SolicitudStatus.PENDIENTE]: "pendiente",
    [SolicitudStatus.APROBADA]: "aprobada",
    [SolicitudStatus.RECHAZADA]: "rechazada",
    [SolicitudStatus.ENTREGADO]: "entregado",
    [SolicitudStatus.DEVUELTO]: "devuelto",
    [SolicitudStatus.CANCELADA]: "cancelada",
  };
  return variants[status] || "default";
}

export function getEquipoStatusLabel(status: EquipoStatus): string {
  const labels: Record<EquipoStatus, string> = {
    [EquipoStatus.DISPONIBLE]: "Disponible",
    [EquipoStatus.PRESTADO]: "Prestado",
    [EquipoStatus.MANTENIMIENTO]: "En Mantenimiento",
    [EquipoStatus.BAJA]: "Dado de Baja",
  };
  return labels[status] || status;
}

export function getSolicitudStatusLabel(status: SolicitudStatus): string {
  const labels: Record<SolicitudStatus, string> = {
    [SolicitudStatus.PENDIENTE]: "Pendiente",
    [SolicitudStatus.APROBADA]: "Aprobada",
    [SolicitudStatus.RECHAZADA]: "Rechazada",
    [SolicitudStatus.ENTREGADO]: "Entregado",
    [SolicitudStatus.DEVUELTO]: "Devuelto",
    [SolicitudStatus.CANCELADA]: "Cancelada",
  };
  return labels[status] || status;
}

// ==========================================
// Status Badge Component
// ==========================================

function StatusBadge({
  className,
  variant,
  status,
  children,
  ...props
}: StatusBadgeProps) {
  // If status is provided, try to determine the variant automatically
  let computedVariant = variant;

  if (status && !variant) {
    // Check if it's an EquipoStatus
    if (Object.values(EquipoStatus).includes(status as EquipoStatus)) {
      computedVariant = getEquipoStatusVariant(status as EquipoStatus);
    }
    // Check if it's a SolicitudStatus
    else if (Object.values(SolicitudStatus).includes(status as SolicitudStatus)) {
      computedVariant = getSolicitudStatusVariant(status as SolicitudStatus);
    }
  }

  return (
    <span
      className={cn(statusBadgeVariants({ variant: computedVariant }), className)}
      {...props}
    >
      {children}
    </span>
  );
}

// ==========================================
// Specialized Badge Components
// ==========================================

export function EquipoStatusBadge({
  status,
  className,
  ...props
}: Omit<StatusBadgeProps, "variant"> & { status: EquipoStatus }) {
  return (
    <StatusBadge
      status={status}
      variant={getEquipoStatusVariant(status)}
      className={className}
      {...props}
    >
      {getEquipoStatusLabel(status)}
    </StatusBadge>
  );
}

export function SolicitudStatusBadge({
  status,
  className,
  ...props
}: Omit<StatusBadgeProps, "variant"> & { status: SolicitudStatus }) {
  return (
    <StatusBadge
      status={status}
      variant={getSolicitudStatusVariant(status)}
      className={className}
      {...props}
    >
      {getSolicitudStatusLabel(status)}
    </StatusBadge>
  );
}

export { StatusBadge, statusBadgeVariants };
