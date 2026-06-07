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
import { Input } from '@/components/ui/input'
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
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Monitor,
  AlertCircle,
  X,
  CheckCircle,
  Clock,
  Wrench,
  XCircle
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import type { Equipo, EquipoStatus, ApiResponse } from '@/types'
import { useAuthHeaders } from '@/hooks/use-auth-fetch'

const ESTADOS_EQUIPO: { value: EquipoStatus; label: string }[] = [
  { value: 'DISPONIBLE', label: 'Disponible' },
  { value: 'PRESTADO', label: 'Prestado' },
  { value: 'MANTENIMIENTO', label: 'En Mantenimiento' },
  { value: 'BAJA', label: 'Dado de Baja' },
]

const CATEGORIAS_PREDEFINIDAS = [
  'Proyector',
  'Computadora',
  'Cámara',
  'Micrófono',
  'Altavoz',
  'Grabadora',
  'Pantalla',
  'Otro'
]

interface EquiposManagerProps {
  onRefresh?: () => void
}

interface EquipoFormData {
  codigo: string
  nombre: string
  descripcion: string
  categoria: string
  marca: string
  modelo: string
  numeroSerie: string
  estado: EquipoStatus
  ubicacion: string
  observaciones: string
}

const initialFormData: EquipoFormData = {
  codigo: '',
  nombre: '',
  descripcion: '',
  categoria: '',
  marca: '',
  modelo: '',
  numeroSerie: '',
  estado: 'DISPONIBLE',
  ubicacion: '',
  observaciones: ''
}

export function EquiposManager({ onRefresh }: EquiposManagerProps) {
  const { getHeaders } = useAuthHeaders()
  const { toast } = useToast()
  const [equipos, setEquipos] = useState<Equipo[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategoria, setFilterCategoria] = useState<string>('todos')
  const [filterEstado, setFilterEstado] = useState<string>('todos')
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [editingEquipo, setEditingEquipo] = useState<Equipo | null>(null)
  const [formData, setFormData] = useState<EquipoFormData>(initialFormData)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingEquipo, setDeletingEquipo] = useState<Equipo | null>(null)

  // Categorías dinámicas
  const [categorias, setCategorias] = useState<string[]>(CATEGORIAS_PREDEFINIDAS)

  useEffect(() => {
    fetchEquipos()
  }, [])

  useEffect(() => {
    // Update categorías based on equipos
    const uniqueCategorias = new Set(equipos.map(e => e.categoria))
    setCategorias([...CATEGORIAS_PREDEFINIDAS, ...Array.from(uniqueCategorias).filter(c => !CATEGORIAS_PREDEFINIDAS.includes(c))])
  }, [equipos])

  const fetchEquipos = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/equipos', { headers: getHeaders() })
      const data: ApiResponse<Equipo[]> = await response.json()

      if (data.success && data.data) {
        setEquipos(data.data)
      } else {
        throw new Error(data.error || 'Error al cargar equipos')
      }
    } catch (error) {
      console.error('Error fetching equipos:', error)
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los equipos',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Filter equipos
  const filteredEquipos = equipos.filter(equipo => {
    const matchesSearch = searchTerm === '' || 
      equipo.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      equipo.codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (equipo.descripcion?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false)
    
    const matchesCategoria = filterCategoria === 'todos' || equipo.categoria === filterCategoria
    const matchesEstado = filterEstado === 'todos' || equipo.estado === filterEstado

    return matchesSearch && matchesCategoria && matchesEstado
  })

  const getEstadoBadgeVariant = (estado: EquipoStatus): "default" | "secondary" | "destructive" | "outline" => {
    switch (estado) {
      case 'DISPONIBLE': return 'default'
      case 'PRESTADO': return 'secondary'
      case 'MANTENIMIENTO': return 'outline'
      case 'BAJA': return 'destructive'
      default: return 'secondary'
    }
  }

  const getEstadoIcon = (estado: EquipoStatus) => {
    switch (estado) {
      case 'DISPONIBLE': return <CheckCircle className="h-3 w-3" />
      case 'PRESTADO': return <Clock className="h-3 w-3" />
      case 'MANTENIMIENTO': return <Wrench className="h-3 w-3" />
      case 'BAJA': return <XCircle className="h-3 w-3" />
      default: return null
    }
  }

  const handleOpenModal = (equipo?: Equipo) => {
    if (equipo) {
      setEditingEquipo(equipo)
      setFormData({
        codigo: equipo.codigo,
        nombre: equipo.nombre,
        descripcion: equipo.descripcion || '',
        categoria: equipo.categoria,
        marca: equipo.marca || '',
        modelo: equipo.modelo || '',
        numeroSerie: equipo.numeroSerie || '',
        estado: equipo.estado,
        ubicacion: equipo.ubicacion || '',
        observaciones: equipo.observaciones || ''
      })
    } else {
      setEditingEquipo(null)
      setFormData(initialFormData)
    }
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingEquipo(null)
    setFormData(initialFormData)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      if (!formData.codigo || !formData.nombre || !formData.categoria) {
        toast({
          title: 'Error',
          description: 'Los campos código, nombre y categoría son obligatorios',
          variant: 'destructive'
        })
        setIsSubmitting(false)
        return
      }

      const url = editingEquipo ? `/api/equipos/${editingEquipo.id}` : '/api/equipos'
      const method = editingEquipo ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: editingEquipo ? 'Equipo actualizado' : 'Equipo creado',
          description: editingEquipo 
            ? 'El equipo ha sido actualizado correctamente'
            : 'El equipo ha sido creado correctamente'
        })
        handleCloseModal()
        fetchEquipos()
        onRefresh?.()
      } else {
        throw new Error(data.error || 'Error al guardar el equipo')
      }
    } catch (error) {
      console.error('Error saving equipo:', error)
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'No se pudo guardar el equipo',
        variant: 'destructive'
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingEquipo) return

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/equipos/${deletingEquipo.id}`, {
        method: 'DELETE',
        headers: getHeaders()
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: 'Equipo eliminado',
          description: 'El equipo ha sido eliminado correctamente'
        })
        setIsDeleteDialogOpen(false)
        setDeletingEquipo(null)
        fetchEquipos()
        onRefresh?.()
      } else {
        throw new Error(data.error || 'Error al eliminar el equipo')
      }
    } catch (error) {
      console.error('Error deleting equipo:', error)
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'No se pudo eliminar el equipo',
        variant: 'destructive'
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const openDeleteDialog = (equipo: Equipo) => {
    setDeletingEquipo(equipo)
    setIsDeleteDialogOpen(true)
  }

  return (
    <div className="space-y-6">
      {/* Header and Actions */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <CardTitle className="flex items-center gap-2">
              <Monitor className="h-5 w-5" />
              Gestión de Equipos
            </CardTitle>
            <Button onClick={() => handleOpenModal()} className="flex items-center gap-2 w-full md:w-auto">
              <Plus className="h-4 w-4" />
              Nuevo Equipo
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-col gap-4 md:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por código, nombre o descripción..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filterCategoria} onValueChange={setFilterCategoria}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Categoría" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todas las categorías</SelectItem>
                {categorias.map((cat) => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterEstado} onValueChange={setFilterEstado}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los estados</SelectItem>
                {ESTADOS_EQUIPO.map((estado) => (
                  <SelectItem key={estado.value} value={estado.value}>
                    {estado.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">
              Cargando equipos...
            </div>
          ) : filteredEquipos.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Monitor className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No se encontraron equipos</p>
              {(searchTerm || filterCategoria !== 'todos' || filterEstado !== 'todos') && (
                <Button variant="link" onClick={() => {
                  setSearchTerm('')
                  setFilterCategoria('todos')
                  setFilterEstado('todos')
                }}>
                  Limpiar filtros
                </Button>
              )}
            </div>
          ) : (
            <ScrollArea className="h-[500px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Ubicación</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEquipos.map((equipo) => (
                    <TableRow key={equipo.id}>
                      <TableCell className="font-mono text-sm">{equipo.codigo}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{equipo.nombre}</p>
                          {equipo.marca && (
                            <p className="text-xs text-muted-foreground">
                              {equipo.marca} {equipo.modelo}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{equipo.categoria}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getEstadoBadgeVariant(equipo.estado)} className="flex items-center gap-1 w-fit">
                          {getEstadoIcon(equipo.estado)}
                          {ESTADOS_EQUIPO.find(e => e.value === equipo.estado)?.label || equipo.estado}
                        </Badge>
                      </TableCell>
                      <TableCell>{equipo.ubicacion || '-'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenModal(equipo)}
                            title="Editar"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openDeleteDialog(equipo)}
                            title="Eliminar"
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingEquipo ? 'Editar Equipo' : 'Nuevo Equipo'}
            </DialogTitle>
            <DialogDescription>
              {editingEquipo 
                ? 'Modifica los datos del equipo'
                : 'Complete los datos para registrar un nuevo equipo'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="codigo">Código *</Label>
                <Input
                  id="codigo"
                  value={formData.codigo}
                  onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                  placeholder="EQ-001"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nombre">Nombre *</Label>
                <Input
                  id="nombre"
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  placeholder="Proyector Epson"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="descripcion">Descripción</Label>
              <Textarea
                id="descripcion"
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                placeholder="Descripción del equipo..."
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="categoria">Categoría *</Label>
                <Select 
                  value={formData.categoria} 
                  onValueChange={(value) => setFormData({ ...formData, categoria: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {categorias.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="estado">Estado</Label>
                <Select 
                  value={formData.estado} 
                  onValueChange={(value: EquipoStatus) => setFormData({ ...formData, estado: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar estado" />
                  </SelectTrigger>
                  <SelectContent>
                    {ESTADOS_EQUIPO.map((estado) => (
                      <SelectItem key={estado.value} value={estado.value}>
                        {estado.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="marca">Marca</Label>
                <Input
                  id="marca"
                  value={formData.marca}
                  onChange={(e) => setFormData({ ...formData, marca: e.target.value })}
                  placeholder="Epson"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="modelo">Modelo</Label>
                <Input
                  id="modelo"
                  value={formData.modelo}
                  onChange={(e) => setFormData({ ...formData, modelo: e.target.value })}
                  placeholder="EB-X51"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="numeroSerie">Número de Serie</Label>
                <Input
                  id="numeroSerie"
                  value={formData.numeroSerie}
                  onChange={(e) => setFormData({ ...formData, numeroSerie: e.target.value })}
                  placeholder="SN123456789"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ubicacion">Ubicación</Label>
                <Input
                  id="ubicacion"
                  value={formData.ubicacion}
                  onChange={(e) => setFormData({ ...formData, ubicacion: e.target.value })}
                  placeholder="Almacén A, Estante 3"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="observaciones">Observaciones</Label>
              <Textarea
                id="observaciones"
                value={formData.observaciones}
                onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
                placeholder="Notas adicionales..."
                rows={2}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseModal}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Guardando...' : editingEquipo ? 'Actualizar' : 'Crear'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              Confirmar Eliminación
            </DialogTitle>
            <DialogDescription>
              ¿Está seguro que desea eliminar el equipo <strong>{deletingEquipo?.nombre}</strong>?
              <br />
              Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsDeleteDialogOpen(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDelete}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Eliminando...' : 'Eliminar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
