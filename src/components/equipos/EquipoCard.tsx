"use client";

import * as React from "react";
import Link from "next/link";
import {
  Package,
  MapPin,
  Tag,
  Edit,
  Eye,
  MoreHorizontal,
  Trash2,
  Calendar,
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
import { EquipoStatusBadge } from "@/components/ui/status-badge";
import type { Equipo, EquipoStatus } from "@/types";
import { isAdmin } from "@/stores/auth-store";
import { useUser } from "@/stores/auth-store";

// ==========================================
// Types
// ==========================================

interface EquipoCardProps {
  equipo: Equipo;
  onEdit?: (equipo: Equipo) => void;
  onDelete?: (equipo: Equipo) => void;
  onView?: (equipo: Equipo) => void;
  showActions?: boolean;
}

// ==========================================
// Helper Functions
// ==========================================

function getCategoryLabel(categoria: string): string {
  const categories: Record<string, string> = {
    proyector: "Proyector",
    laptop: "Laptop",
    camara: "Cámara",
    microfono: "Micrófono",
    altavoz: "Altavoz",
    cable: "Cable",
    adaptador: "Adaptador",
    tripod: "Trípode",
    pantalla: "Pantalla",
    otro: "Otro",
  };
  return categories[categoria.toLowerCase()] || categoria;
}

// ==========================================
// Equipo Card Component
// ==========================================

export function EquipoCard({
  equipo,
  onEdit,
  onDelete,
  onView,
  showActions = true,
}: EquipoCardProps) {
  const user = useUser();
  const canEdit = isAdmin(user);
  const canDelete = isAdmin(user);

  const handleEdit = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onEdit?.(equipo);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onDelete?.(equipo);
  };

  const handleView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onView?.(equipo);
  };

  return (
    <Card className="group relative overflow-hidden transition-all hover:shadow-md">
      {/* Status Badge */}
      <div className="absolute right-3 top-3 z-10">
        <EquipoStatusBadge status={equipo.estado as EquipoStatus} />
      </div>

      <CardHeader className="pb-2">
        <div className="flex items-start gap-3 pr-20">
          {/* Icon */}
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <Package className="h-6 w-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <CardTitle className="line-clamp-1 text-base">
              {equipo.nombre}
            </CardTitle>
            <CardDescription className="line-clamp-1">
              {equipo.codigo}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pb-3">
        <div className="space-y-2 text-sm">
          {/* Category & Brand */}
          <div className="flex items-center gap-2 text-muted-foreground">
            <Tag className="h-4 w-4 shrink-0" />
            <span className="truncate">
              {getCategoryLabel(equipo.categoria)}
              {equipo.marca && ` • ${equipo.marca}`}
              {equipo.modelo && ` ${equipo.modelo}`}
            </span>
          </div>

          {/* Location */}
          {equipo.ubicacion && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="h-4 w-4 shrink-0" />
              <span className="truncate">{equipo.ubicacion}</span>
            </div>
          )}

          {/* Description */}
          {equipo.descripcion && (
            <p className="line-clamp-2 text-muted-foreground">
              {equipo.descripcion}
            </p>
          )}
        </div>
      </CardContent>

      {/* Actions */}
      {showActions && (
        <CardFooter className="border-t pt-3">
          <div className="flex w-full items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleView}
                className="gap-1"
              >
                <Eye className="h-4 w-4" />
                <span className="hidden sm:inline">Ver</span>
              </Button>
              {canEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleEdit}
                  className="gap-1"
                >
                  <Edit className="h-4 w-4" />
                  <span className="hidden sm:inline">Editar</span>
                </Button>
              )}
            </div>

            {canDelete && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal className="h-4 w-4" />
                    <span className="sr-only">Más opciones</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleView}>
                    <Eye className="mr-2 h-4 w-4" />
                    Ver detalles
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleEdit}>
                    <Edit className="mr-2 h-4 w-4" />
                    Editar
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleDelete}
                    className="text-red-600 focus:text-red-600"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Eliminar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </CardFooter>
      )}
    </Card>
  );
}

// ==========================================
// Compact Card Variant
// ==========================================

export function EquipoCardCompact({
  equipo,
  onSelect,
  selected,
}: {
  equipo: Equipo;
  onSelect?: (equipo: Equipo) => void;
  selected?: boolean;
}) {
  return (
    <div
      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${
        selected
          ? "border-primary bg-primary/5"
          : "hover:border-primary/50 hover:bg-accent"
      }`}
      onClick={() => onSelect?.(equipo)}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
        <Package className="h-5 w-5 text-primary" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-sm">{equipo.nombre}</p>
        <p className="truncate text-xs text-muted-foreground">
          {equipo.codigo} • {getCategoryLabel(equipo.categoria)}
        </p>
      </div>
      <EquipoStatusBadge status={equipo.estado as EquipoStatus} />
    </div>
  );
}

// ==========================================
// Skeleton Card
// ==========================================

export function EquipoCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex items-start gap-3">
          <div className="h-12 w-12 animate-pulse rounded-lg bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="pb-3">
        <div className="space-y-2">
          <div className="h-3 w-full animate-pulse rounded bg-muted" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
        </div>
      </CardContent>
      <CardFooter className="border-t pt-3">
        <div className="flex gap-2">
          <div className="h-8 w-16 animate-pulse rounded bg-muted" />
          <div className="h-8 w-16 animate-pulse rounded bg-muted" />
        </div>
      </CardFooter>
    </Card>
  );
}
