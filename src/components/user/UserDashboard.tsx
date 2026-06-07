'use client';

import { useEffect, useState } from 'react';
import { useAuthStore, useUser } from '@/stores/auth-store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Package,
  Clock,
  AlertTriangle,
  Plus,
  CalendarDays,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import type { Solicitud } from '@/types';
import { useAuthHeaders } from '@/hooks/use-auth-fetch';

interface UserStats {
  activeLoans: number;
  pendingRequests: number;
  activeSolicitudes: Solicitud[];
}

const MAX_ACTIVE_LOANS = 8;

interface UserDashboardProps {
  onNewSolicitud: () => void;
}

export function UserDashboard({ onNewSolicitud }: UserDashboardProps) {
  const { getHeaders } = useAuthHeaders();
  const user = useUser();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;

      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch('/api/solicitudes', { headers: getHeaders() });

        if (!response.ok) {
          throw new Error('Error al obtener estadísticas');
        }

        const result = await response.json();
        // Handle both direct array and wrapped response formats
        const solicitudes: Solicitud[] = Array.isArray(result) ? result : (result.data || []);

        // Calculate active loans (PENDIENTE, APROBADA, ENTREGADO)
        const activeSolicitudes = solicitudes.filter(
          (s) => ['PENDIENTE', 'APROBADA', 'ENTREGADO'].includes(s.estado)
        );

        const pendingRequests = solicitudes.filter(
          (s) => s.estado === 'PENDIENTE'
        ).length;

        setStats({
          activeLoans: activeSolicitudes.length,
          pendingRequests,
          activeSolicitudes,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error desconocido');
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, [user]);

  const isAtLimit = stats?.activeLoans !== undefined && stats.activeLoans >= MAX_ACTIVE_LOANS;
  const progressValue = stats ? (stats.activeLoans / MAX_ACTIVE_LOANS) * 100 : 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight">
          Bienvenido, {user?.nombre} {user?.apellido}
        </h1>
        <p className="text-muted-foreground">
          Gestiona tus solicitudes de préstamo de equipos audiovisuales
        </p>
      </div>

      {/* Warning Alert for Max Loans */}
      {isAtLimit && (
        <Alert variant="destructive" className="animate-pulse">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Límite alcanzado</AlertTitle>
          <AlertDescription>
            Tienes el máximo de {MAX_ACTIVE_LOANS} préstamos activos. 
            Debes devolver o cancelar un préstamo antes de solicitar uno nuevo.
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Active Loans Card */}
        <Card className={isAtLimit ? 'border-destructive' : ''}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Préstamos Activos
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-bold">
                {stats?.activeLoans ?? 0} / {MAX_ACTIVE_LOANS}
              </div>
              {isAtLimit && (
                <Badge variant="destructive" className="ml-2">
                  Límite
                </Badge>
              )}
            </div>
            <Progress
              value={progressValue}
              className="mt-2"
              indicatorClassName={isAtLimit ? 'bg-destructive' : ''}
            />
            <p className="text-xs text-muted-foreground mt-2">
              Máximo {MAX_ACTIVE_LOANS} préstamos simultáneos
            </p>
          </CardContent>
        </Card>

        {/* Pending Requests Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Solicitudes Pendientes
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.pendingRequests ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-2">
              En espera de aprobación
            </p>
          </CardContent>
        </Card>

        {/* Quick Action Card */}
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Acción Rápida
            </CardTitle>
            <Plus className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <Button
              className="w-full"
              onClick={onNewSolicitud}
              disabled={isAtLimit}
            >
              <Plus className="h-4 w-4 mr-2" />
              Nueva Solicitud
            </Button>
            {isAtLimit && (
              <p className="text-xs text-destructive mt-2 text-center">
                Límite de préstamos alcanzado
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active Loans List */}
      {stats?.activeSolicitudes && stats.activeSolicitudes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Mis Préstamos Activos</CardTitle>
            <CardDescription>
              Equipos que tienes solicitados o en préstamo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.activeSolicitudes.map((solicitud) => (
                <div
                  key={solicitud.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0">
                      {solicitud.estado === 'PENDIENTE' && (
                        <Clock className="h-5 w-5 text-yellow-500" />
                      )}
                      {solicitud.estado === 'APROBADA' && (
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                      )}
                      {solicitud.estado === 'ENTREGADO' && (
                        <Package className="h-5 w-5 text-blue-500" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-sm">
                        {solicitud.codigo}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(solicitud.fechaInicio).toLocaleDateString('es-ES')} - {' '}
                        {new Date(solicitud.fechaFin).toLocaleDateString('es-ES')}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      solicitud.estado === 'PENDIENTE'
                        ? 'outline'
                        : solicitud.estado === 'APROBADA'
                        ? 'default'
                        : 'secondary'
                    }
                  >
                    {solicitud.estado === 'PENDIENTE' && 'Pendiente'}
                    {solicitud.estado === 'APROBADA' && 'Aprobada'}
                    {solicitud.estado === 'ENTREGADO' && 'Entregado'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
