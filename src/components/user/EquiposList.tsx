'use client';

import { useEffect, useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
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
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Search,
  Package,
  MapPin,
  Tag,
  AlertTriangle,
  Loader2,
  X,
} from 'lucide-react';
import type { Equipo, EquipoStatus } from '@/types';
import { useAuthHeaders } from '@/hooks/use-auth-fetch';

interface EquiposListProps {
  onSelectEquipo: (equipo: Equipo) => void;
}

export function EquiposList({ onSelectEquipo }: EquiposListProps) {
  const { getHeaders } = useAuthHeaders();
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [categorias, setCategorias] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoria, setSelectedCategoria] = useState<string>('all');

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Fetch equipos with DISPONIBLE status
        const equiposResponse = await fetch('/api/equipos?estado=DISPONIBLE', { headers: getHeaders() });

        if (!equiposResponse.ok) {
          throw new Error('Error al obtener equipos');
        }

        const equiposData = await equiposResponse.json();
        setEquipos(equiposData.data || []);

        // Fetch categories
        const categoriasResponse = await fetch('/api/equipos/categorias', { headers: getHeaders() });

        if (categoriasResponse.ok) {
          const categoriasData = await categoriasResponse.json();
          setCategorias(categoriasData.data || []);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error desconocido');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter equipos based on search and category
  const filteredEquipos = useMemo(() => {
    return equipos.filter((equipo) => {
      // Category filter
      if (selectedCategoria !== 'all' && equipo.categoria !== selectedCategoria) {
        return false;
      }

      // Search filter
      if (searchTerm) {
        const search = searchTerm.toLowerCase();
        return (
          equipo.nombre.toLowerCase().includes(search) ||
          equipo.codigo.toLowerCase().includes(search) ||
          equipo.descripcion?.toLowerCase().includes(search) ||
          equipo.marca?.toLowerCase().includes(search) ||
          equipo.modelo?.toLowerCase().includes(search)
        );
      }

      return true;
    });
  }, [equipos, searchTerm, selectedCategoria]);

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCategoria('all');
  };

  const hasActiveFilters = searchTerm !== '' || selectedCategoria !== 'all';

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex gap-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-48" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-5 w-24 mb-2" />
                <Skeleton className="h-6 w-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <AlertDialog open={true}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Error
            </AlertDialogTitle>
            <AlertDialogDescription>{error}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => window.location.reload()}>
              Reintentar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre, código, marca..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={selectedCategoria} onValueChange={setSelectedCategoria}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Categoría" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las categorías</SelectItem>
            {categorias.map((categoria) => (
              <SelectItem key={categoria} value={categoria}>
                {categoria}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasActiveFilters && (
          <Button variant="ghost" size="icon" onClick={clearFilters}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Results count */}
      <div className="text-sm text-muted-foreground">
        {filteredEquipos.length} equipo{filteredEquipos.length !== 1 ? 's' : ''} disponible{filteredEquipos.length !== 1 ? 's' : ''}
      </div>

      {/* Equipment Grid */}
      {filteredEquipos.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-lg font-medium text-muted-foreground">
              No hay equipos disponibles
            </p>
            <p className="text-sm text-muted-foreground">
              {hasActiveFilters
                ? 'Intenta con otros filtros de búsqueda'
                : 'Todos los equipos están en uso'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEquipos.map((equipo) => (
            <Card
              key={equipo.id}
              className="cursor-pointer hover:border-primary/50 hover:shadow-md transition-all"
              onClick={() => onSelectEquipo(equipo)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="secondary" className="text-xs">
                    <Tag className="h-3 w-3 mr-1" />
                    {equipo.categoria}
                  </Badge>
                  <Badge variant="default" className="bg-green-600">
                    Disponible
                  </Badge>
                </div>
                <CardTitle className="text-base mt-2 line-clamp-1">
                  {equipo.nombre}
                </CardTitle>
                <CardDescription className="text-xs font-mono">
                  {equipo.codigo}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {equipo.marca && equipo.modelo && (
                    <p className="text-sm text-muted-foreground">
                      {equipo.marca} - {equipo.modelo}
                    </p>
                  )}
                  {equipo.ubicacion && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      <span className="truncate">{equipo.ubicacion}</span>
                    </div>
                  )}
                  {equipo.descripcion && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {equipo.descripcion}
                    </p>
                  )}
                </div>
                <Button
                  className="w-full mt-4"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectEquipo(equipo);
                  }}
                >
                  Solicitar
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
