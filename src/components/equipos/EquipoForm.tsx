"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EquipoStatus } from "@/types";
import type { Equipo, CreateEquipoDTO, UpdateEquipoDTO } from "@/types";

// ==========================================
// Validation Schema
// ==========================================

const equipoFormSchema = z.object({
  codigo: z
    .string()
    .min(1, "El código es requerido")
    .max(50, "El código no puede exceder 50 caracteres")
    .regex(/^[A-Z0-9-]+$/, "El código debe contener solo letras mayúsculas, números y guiones"),
  nombre: z
    .string()
    .min(1, "El nombre es requerido")
    .max(100, "El nombre no puede exceder 100 caracteres"),
  descripcion: z.string().max(500, "La descripción no puede exceder 500 caracteres").optional(),
  categoria: z.string().min(1, "La categoría es requerida"),
  marca: z.string().max(50, "La marca no puede exceder 50 caracteres").optional(),
  modelo: z.string().max(50, "El modelo no puede exceder 50 caracteres").optional(),
  numeroSerie: z.string().max(50, "El número de serie no puede exceder 50 caracteres").optional(),
  estado: z.nativeEnum(EquipoStatus, {
    errorMap: () => ({ message: "Seleccione un estado válido" }),
  }),
  ubicacion: z.string().max(100, "La ubicación no puede exceder 100 caracteres").optional(),
  observaciones: z.string().max(500, "Las observaciones no pueden exceder 500 caracteres").optional(),
});

type EquipoFormData = z.infer<typeof equipoFormSchema>;

// ==========================================
// Types
// ==========================================

interface EquipoFormProps {
  equipo?: Equipo;
  onSubmit: (data: CreateEquipoDTO | UpdateEquipoDTO) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
  mode?: "create" | "edit";
}

// ==========================================
// Constants
// ==========================================

const categorias = [
  { value: "proyector", label: "Proyector" },
  { value: "laptop", label: "Laptop" },
  { value: "camara", label: "Cámara" },
  { value: "microfono", label: "Micrófono" },
  { value: "altavoz", label: "Altavoz" },
  { value: "cable", label: "Cable" },
  { value: "adaptador", label: "Adaptador" },
  { value: "tripod", label: "Trípode" },
  { value: "pantalla", label: "Pantalla" },
  { value: "otro", label: "Otro" },
];

const estados = [
  { value: EquipoStatus.DISPONIBLE, label: "Disponible" },
  { value: EquipoStatus.PRESTADO, label: "Prestado" },
  { value: EquipoStatus.MANTENIMIENTO, label: "En Mantenimiento" },
  { value: EquipoStatus.BAJA, label: "Dado de Baja" },
];

// ==========================================
// Equipo Form Component
// ==========================================

export function EquipoForm({
  equipo,
  onSubmit,
  onCancel,
  isLoading = false,
  mode = "create",
}: EquipoFormProps) {
  const form = useForm<EquipoFormData>({
    resolver: zodResolver(equipoFormSchema),
    defaultValues: {
      codigo: equipo?.codigo || "",
      nombre: equipo?.nombre || "",
      descripcion: equipo?.descripcion || "",
      categoria: equipo?.categoria || "",
      marca: equipo?.marca || "",
      modelo: equipo?.modelo || "",
      numeroSerie: equipo?.numeroSerie || "",
      estado: equipo?.estado || EquipoStatus.DISPONIBLE,
      ubicacion: equipo?.ubicacion || "",
      observaciones: equipo?.observaciones || "",
    },
  });

  const handleSubmit = async (data: EquipoFormData) => {
    try {
      // Convert empty strings to undefined for optional fields
      const formData: CreateEquipoDTO | UpdateEquipoDTO = {
        ...data,
        descripcion: data.descripcion || undefined,
        marca: data.marca || undefined,
        modelo: data.modelo || undefined,
        numeroSerie: data.numeroSerie || undefined,
        ubicacion: data.ubicacion || undefined,
        observaciones: data.observaciones || undefined,
      };
      await onSubmit(formData);
    } catch (error) {
      console.error("Error submitting form:", error);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>
          {mode === "create" ? "Nuevo Equipo" : "Editar Equipo"}
        </CardTitle>
        <CardDescription>
          {mode === "create"
            ? "Complete los datos para registrar un nuevo equipo audiovisual."
            : "Modifique los datos del equipo según sea necesario."}
        </CardDescription>
      </CardHeader>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)}>
          <CardContent className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground">
                Información Básica
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="codigo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Código *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ej: PROY-001"
                          {...field}
                          className="uppercase"
                        />
                      </FormControl>
                      <FormDescription>
                        Código único del equipo
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="nombre"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre *</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: Proyector Epson EB-X51" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="descripcion"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descripción</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Descripción detallada del equipo..."
                        className="resize-none"
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Category & Status */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground">
                Categoría y Estado
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="categoria"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Categoría *</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Seleccione una categoría" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categorias.map((cat) => (
                            <SelectItem key={cat.value} value={cat.value}>
                              {cat.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="estado"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Estado *</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Seleccione un estado" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {estados.map((estado) => (
                            <SelectItem key={estado.value} value={estado.value}>
                              {estado.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Technical Details */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground">
                Detalles Técnicos
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="marca"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Marca</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: Epson" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="modelo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Modelo</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: EB-X51" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="numeroSerie"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Número de Serie</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: SN123456789" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="ubicacion"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ubicación</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: Almacén A, Estante 3" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Observations */}
            <FormField
              control={form.control}
              name="observaciones"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observaciones</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Notas adicionales sobre el equipo..."
                      className="resize-none"
                      rows={2}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>

          <CardFooter className="flex justify-between border-t pt-6">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                <X className="mr-2 h-4 w-4" />
                Cancelar
              </Button>
            )}
            <Button type="submit" disabled={isLoading} className="ml-auto">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Guardar Equipo
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}

// ==========================================
// Compact Form Variant
// ==========================================

export function EquipoFormCompact({
  onSubmit,
  isLoading = false,
}: {
  onSubmit: (data: CreateEquipoDTO) => Promise<void>;
  isLoading?: boolean;
}) {
  const form = useForm<EquipoFormData>({
    resolver: zodResolver(equipoFormSchema),
    defaultValues: {
      codigo: "",
      nombre: "",
      descripcion: "",
      categoria: "",
      marca: "",
      modelo: "",
      numeroSerie: "",
      estado: EquipoStatus.DISPONIBLE,
      ubicacion: "",
      observaciones: "",
    },
  });

  const handleSubmit = async (data: EquipoFormData) => {
    const formData: CreateEquipoDTO = {
      ...data,
      descripcion: data.descripcion || undefined,
      marca: data.marca || undefined,
      modelo: data.modelo || undefined,
      numeroSerie: data.numeroSerie || undefined,
      ubicacion: data.ubicacion || undefined,
      observaciones: data.observaciones || undefined,
    };
    await onSubmit(formData);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="codigo"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Código *</FormLabel>
                <FormControl>
                  <Input placeholder="PROY-001" {...field} className="uppercase" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="nombre"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre *</FormLabel>
                <FormControl>
                  <Input placeholder="Nombre del equipo" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="categoria"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Categoría *</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {categorias.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="estado"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Estado *</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {estados.map((estado) => (
                      <SelectItem key={estado.value} value={estado.value}>
                        {estado.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <Button type="submit" disabled={isLoading} className="w-full">
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Crear Equipo
        </Button>
      </form>
    </Form>
  );
}
