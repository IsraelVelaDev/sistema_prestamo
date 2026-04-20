# Sistema de Control de Préstamos de Equipos Audiovisuales

Sistema web completo para la gestión de préstamos de equipos audiovisuales en una universidad, desarrollado con Next.js 16, TypeScript, Prisma ORM y shadcn/ui.

## 📋 Tabla de Contenidos

- [Características](#características)
- [Stack Tecnológico](#stack-tecnológico)
- [Requisitos Previos](#requisitos-previos)
- [Instalación](#instalación)
- [Ejecución](#ejecución)
- [Usuarios de Prueba](#usuarios-de-prueba)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [API Endpoints](#api-endpoints)
- [Modelo de Base de Datos](#modelo-de-base-de-datos)

## ✨ Características

### Roles del Sistema

| Rol | Descripción | Permisos |
|-----|-------------|----------|
| **Administrador** | Gestiona el sistema completo | CRUD equipos, aprobar/rechazar solicitudes, registrar devoluciones |
| **Usuario Solicitante** | Solicita préstamos | Ver equipos disponibles, crear solicitudes, ver sus préstamos |
| **Director** | Visualiza reportes | Ver estadísticas y reportes mensuales, exportar CSV |

### Funcionalidades Principales

- ✅ **Autenticación por roles** - Login/registro con validación de credenciales
- ✅ **Gestión de equipos** - CRUD completo con estados (Disponible, Prestado, Mantenimiento, Baja)
- ✅ **Solicitudes de préstamo** - Creación con selección de fechas y verificación de disponibilidad
- ✅ **Aprobación/Rechazo** - Flujo de aprobación con motivos de rechazo
- ✅ **Registro de devoluciones** - Control de estado del equipo al devolver
- ✅ **Control de reiterancia** - Máximo 2 préstamos activos por usuario
- ✅ **Reportes mensuales** - Estadísticas y gráficos por período
- ✅ **Exportación CSV** - Descarga de reportes mensuales

## 🛠 Stack Tecnológico

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| **Next.js** | 16.x | Framework fullstack con App Router |
| **TypeScript** | 5.x | Tipado estático |
| **Prisma ORM** | 6.x | ORM con SQLite |
| **shadcn/ui** | Latest | Componentes UI accesibles |
| **Tailwind CSS** | 4.x | Estilos utilitarios |
| **Zustand** | 5.x | Estado del cliente |
| **Recharts** | 2.x | Gráficos estadísticos |
| **date-fns** | 4.x | Manejo de fechas |

## 📦 Requisitos Previos

- **Node.js** >= 18.x
- **Bun** >= 1.x (recomendado) o npm/yarn/pnpm

## 🚀 Instalación

### 1. Clonar el repositorio

```bash
git clone <repository-url>
cd prestamos-audiovisuales
```

### 2. Instalar dependencias

```bash
bun install
```

### 3. Configurar base de datos

```bash
# Generar cliente Prisma
bun run db:generate

# Crear tablas en la base de datos
bun run db:push

# Ejecutar seed con datos de prueba
bun prisma/seed.ts
```

### 4. Configurar variables de entorno (opcional)

Crear archivo `.env` en la raíz del proyecto:

```env
DATABASE_URL="file:./db/custom.db"
```

## 🏃 Ejecución

### Modo Desarrollo

```bash
bun run dev
```

El servidor estará disponible en `http://localhost:3000`

### Verificar Calidad de Código

```bash
bun run lint
```

## 👤 Usuarios de Prueba

El sistema incluye **16 usuarios** de demostración con datos realistas:

**📧 TODOS USAN LA MISMA CONTRASEÑA: `password123`**

### Administradores (2)
| Email | Nombre |
|-------|--------|
| admin@universidad.edu | Carlos Mendoza |
| sofia.torres@universidad.edu | Sofía Torres |

### Director (1)
| Email | Nombre |
|-------|--------|
| director@universidad.edu | Ana García |

### Profesores (5)
| Email | Nombre |
|-------|--------|
| juan.perez@universidad.edu | Juan Pérez |
| maria.rodriguez@universidad.edu | María Rodríguez |
| pedro.sanchez@universidad.edu | Pedro Sánchez |
| laura.martinez@universidad.edu | Laura Martínez |
| roberto.lopez@universidad.edu | Roberto López |

### Estudiantes (8)
| Email | Nombre |
|-------|--------|
| ana.gonzalez@estudiante.universidad.edu | Ana González |
| carlos.hernandez@estudiante.universidad.edu | Carlos Hernández |
| diana.flores@estudiante.universidad.edu | Diana Flores |
| eduardo.ramirez@estudiante.universidad.edu | Eduardo Ramírez |
| fernanda.castro@estudiante.universidad.edu | Fernanda Castro |
| gabriel.morales@estudiante.universidad.edu | Gabriel Morales |
| isabel.vargas@estudiante.universidad.edu | Isabel Vargas |
| jorge.mendoza@estudiante.universidad.edu | Jorge Mendoza |

### Datos de Demostración
El sistema incluye:
- 📺 **48 equipos** de 9 categorías diferentes
- 📝 **22 solicitudes** en diferentes estados:
  - 6 devueltas (históricas)
  - 6 entregadas (activas)
  - 2 aprobadas (pendientes de entrega)
  - 5 pendientes de aprobación
  - 2 rechazadas
  - 1 cancelada
- 📦 **6 devoluciones** registradas

## 📁 Estructura del Proyecto

```
├── prisma/
│   ├── schema.prisma      # Esquema de base de datos
│   └── seed.ts            # Datos iniciales
├── src/
│   ├── app/
│   │   ├── api/           # API Routes
│   │   │   ├── auth/      # Autenticación
│   │   │   ├── equipos/   # Gestión de equipos
│   │   │   ├── solicitudes/ # Solicitudes de préstamo
│   │   │   ├── devoluciones/ # Devoluciones
│   │   │   └── reportes/  # Reportes mensuales
│   │   ├── layout.tsx     # Layout principal
│   │   └── page.tsx       # Página principal
│   ├── components/
│   │   ├── ui/            # Componentes shadcn/ui
│   │   ├── admin/         # Componentes de administrador
│   │   ├── user/          # Componentes de usuario
│   │   ├── director/      # Componentes de director
│   │   └── auth/          # Componentes de autenticación
│   ├── lib/
│   │   ├── auth.ts        # Utilidades de autenticación
│   │   ├── db.ts          # Cliente Prisma
│   │   └── utils.ts       # Utilidades generales
│   ├── stores/
│   │   └── auth-store.ts  # Estado de autenticación
│   ├── hooks/             # Hooks personalizados
│   └── types/
│       └── index.ts       # Tipos TypeScript
├── db/
│   └── custom.db          # Base de datos SQLite
└── package.json
```

## 🔌 API Endpoints

### Autenticación

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/auth/login` | Iniciar sesión |
| POST | `/api/auth/logout` | Cerrar sesión |
| POST | `/api/auth/register` | Registrar nuevo usuario |
| GET | `/api/auth/me` | Obtener usuario actual |

### Equipos

| Método | Endpoint | Descripción | Rol |
|--------|----------|-------------|-----|
| GET | `/api/equipos` | Listar equipos | Todos |
| POST | `/api/equipos` | Crear equipo | Admin |
| GET | `/api/equipos/[id]` | Obtener equipo | Todos |
| PATCH | `/api/equipos/[id]` | Actualizar equipo | Admin |
| DELETE | `/api/equipos/[id]` | Eliminar equipo | Admin |
| GET | `/api/equipos/disponibilidad` | Verificar disponibilidad | Todos |
| GET | `/api/equipos/categorias` | Listar categorías | Todos |

### Solicitudes

| Método | Endpoint | Descripción | Rol |
|--------|----------|-------------|-----|
| GET | `/api/solicitudes` | Listar solicitudes | Todos |
| POST | `/api/solicitudes` | Crear solicitud | Usuario |
| POST | `/api/solicitudes/[id]/aprobar` | Aprobar solicitud | Admin |
| POST | `/api/solicitudes/[id]/rechazar` | Rechazar solicitud | Admin |
| POST | `/api/solicitudes/[id]/entregar` | Entregar equipo | Admin |
| POST | `/api/solicitudes/[id]/cancelar` | Cancelar solicitud | Usuario |

### Devoluciones

| Método | Endpoint | Descripción | Rol |
|--------|----------|-------------|-----|
| GET | `/api/devoluciones` | Listar devoluciones | Admin |
| POST | `/api/devoluciones` | Registrar devolución | Admin |

### Reportes

| Método | Endpoint | Descripción | Rol |
|--------|----------|-------------|-----|
| GET | `/api/reportes/mensual` | Reporte mensual | Admin, Director |
| GET | `/api/reportes/csv` | Exportar CSV | Admin, Director |

## 📊 Modelo de Base de Datos

### Entidades

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Usuario   │────<│  Solicitud  │>────│   Equipo    │
└─────────────┘     └─────────────┘     └─────────────┘
       │                  │
       │                  │
       └──────────────────┤
                          │
                    ┌─────────────┐
                    │ Devolucion  │
                    └─────────────┘
```

### Estados de Solicitud

```
PENDIENTE → APROBADA → ENTREGADO → DEVUELTO
    ↓           ↓
RECHAZADA   CANCELADA
```

### Estados de Equipo

- `DISPONIBLE` - Listo para préstamo
- `PRESTADO` - En préstamo activo
- `MANTENIMIENTO` - En reparación
- `BAJA` - Dado de baja

## 🔒 Control de Reiterancia

El sistema implementa un control que **impide a un usuario tener más de 2 préstamos activos simultáneamente**. Un préstamo activo incluye:

- Solicitudes pendientes de aprobación
- Solicitudes aprobadas (pendientes de entrega)
- Equipos entregados (pendientes de devolución)

## 📈 Reportes

El Dashboard de Director incluye:

- Total de solicitudes del mes
- Solicitudes completadas
- Promedio de días de préstamo
- Distribución por estado
- Préstamos por categoría
- Top 10 usuarios con más solicitudes
- Top 10 equipos más solicitados

### Exportación CSV

Los reportes pueden exportarse en formato CSV con:

- Fecha de generación
- Período del reporte
- Resumen estadístico
- Detalle de solicitudes

---

Desarrollado con ❤️ para la gestión eficiente de recursos audiovisuales universitarios.
