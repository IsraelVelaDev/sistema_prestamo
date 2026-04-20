# Project Worklog

---
## Task ID: 3-c - Loan Request API Routes
### Work Task
Create the loan request (solicitudes) API routes for the university audiovisual equipment loan control system.

### Work Summary

Created the following API routes in `/home/z/my-project/src/app/api/solicitudes/`:

1. **`/api/solicitudes/route.ts`** - GET and POST
   - **GET**: List solicitudes with role-based access control
     - Admin: sees all solicitudes
     - Director: sees all solicitudes (read-only)
     - User: sees only their own solicitudes
     - Supports filters: estado, usuarioId, equipoId, date range (fechaInicioFrom/To, fechaFinFrom/To)
   - **POST**: Create new solicitud
     - Validates required fields (equipoId, fechaInicio, fechaFin, motivo)
     - Validates fechaFin is after fechaInicio
     - Checks equipment exists and is active
     - **Reiteration Control**: Validates user has max 2 active loans (PENDIENTE, APROBADA, ENTREGADO)
     - **Availability Check**: Validates equipment is available for the requested date range
     - Generates unique codigo format: SOL-YYYYMMDD-XXXX
     - Sets estado to PENDIENTE

2. **`/api/solicitudes/[id]/route.ts`** - GET and PUT
   - **GET**: Get solicitud details with full relations (usuario, equipo, aprobadoPor, devolucion)
     - Users can only see their own, Admin/Director can see all
   - **PUT**: Update solicitud
     - Admin: can update estado with validation for valid state transitions, observaciones, motivoRechazo
     - User: can only update their own PENDIENTE solicitudes (fechaInicio, fechaFin, motivo, observaciones)
     - Validates equipment availability when changing dates

3. **`/api/solicitudes/[id]/aprobar/route.ts`** - POST
   - Admin only
   - Changes estado to APROBADA
   - Sets aprobadoPorId and fechaAprobacion
   - Updates equipment estado to PRESTADO (in transaction)

4. **`/api/solicitudes/[id]/rechazar/route.ts`** - POST
   - Admin only
   - Changes estado to RECHAZADA
   - Requires motivoRechazo (validated)

5. **`/api/solicitudes/[id]/entregar/route.ts`** - POST
   - Admin only
   - Changes estado from APROBADA to ENTREGADO

6. **`/api/solicitudes/[id]/cancelar/route.ts`** - POST
   - Users can cancel their own PENDIENTE requests
   - Admins can cancel PENDIENTE or APROBADA requests
   - If cancelling APROBADA, sets equipment back to DISPONIBLE (in transaction)

**Created Auth Helper** (`/home/z/my-project/src/lib/auth.ts`):
- `getCurrentUser()`: Gets session user from cookies
- `isAdmin()`, `isDirector()`, `isUser()`: Role checking helpers
- `canManageSolicitudes()`: Checks if user can approve/reject
- `canViewAllSolicitudes()`: Checks if user can view all (Admin/Director)
- `requireAuth()`: Requires authentication, returns user or error response
- `requireAdmin()`: Requires admin role, returns user or error response

**Business Rules Implemented**:
- Reiteration Control: Max 2 active loans per user
- Date Validation: fechaFin must be after fechaInicio
- Availability Check: Equipment must be available for requested date range
- State Transition Validation: Only valid estado transitions allowed
- Role-based Access Control: Proper permissions for each operation

---
## Task ID: 5-a - Authentication Views
### Work Task
Create a single-page application in `/home/z/my-project/src/app/page.tsx` that handles authentication and routing based on user role for the university audiovisual equipment loan control system.

### Work Summary

Created a comprehensive single-page application in `/home/z/my-project/src/app/page.tsx` with the following features:

**1. Auth Section (Not Logged In)**
- **Login Form**: Email and password fields with validation
- **Register Form**: Full registration with nombre, apellido, email, password, confirm password, telefono
- **Form Validation**: Client-side validation for required fields, password length, email format, password match
- **Error Display**: Visual error messages using AlertCircle icon in red alert boxes
- **Loading States**: Spinner indicators during form submission
- **Toggle**: Seamless switching between login and register views
- **Styling**: Dark theme with gradient background, centered form, professional university branding

**2. Main App Section (Logged In)**
- **Header**: Logo, user info with role badge, logout button
- **Sidebar**: Collapsible navigation with role-based menu items
- **Content Area**: Dynamic content based on selected section
- **Footer**: University branding with copyright

**3. Role-Based Navigation**
- **ADMIN**: Dashboard (stats cards), Equipos management, Solicitudes management (approve/reject actions), Devoluciones
- **USER**: View Equipos catalog, Create Nueva Solicitud, View Mis Solicitudes
- **DIRECTOR**: Dashboard with reports, Export CSV functionality

**4. Dashboard Features**
- **Stats Cards**: Total equipos, disponibles, prestados, solicitudes pendientes
- **Equipment Cards**: Category icons, status badges, equipment details
- **Solicitudes List**: Status badges, user info, date ranges, approve/reject buttons for admins
- **New Solicitud Form**: Equipment selection, date pickers, motivo field, observaciones

**5. State Management**
- Uses `useAuthStore` for authentication state (user, isAuthenticated, isLoading)
- Local state for current section/view navigation
- Form state with useState for all form inputs
- Automatic session restoration on page load via `/api/auth/me`

**6. Styling & UI**
- Dark theme with slate-900 background
- Emerald/teal accent colors for primary actions
- shadcn/ui components: Card, Input, Button, Label, Badge, ScrollArea, Separator
- Responsive design with grid layouts
- Smooth transitions and hover effects
- Lucide icons for visual clarity

**7. API Integration**
- `/api/auth/login` - User authentication
- `/api/auth/register` - New user registration
- `/api/auth/me` - Session validation
- `/api/auth/logout` - Session termination
- `/api/equipos` - Equipment listing
- `/api/solicitudes` - Solicitudes CRUD operations

---
## Task ID: 5-d - Director Views for Reports and Analytics
### Work Task
Create director components in `/home/z/my-project/src/components/director/` for reports and analytics, including overview stats, charts, month selector, and CSV export functionality.

### Work Summary

Created the following components in `/home/z/my-project/src/components/director/`:

1. **`StatsCard.tsx`** - Reusable card component for displaying statistics
   - Props: title, value, icon, trend (optional), className
   - Displays value with optional trend percentage (color-coded: green for positive, red for negative)
   - Icon with subtle background styling
   - Card with shadow and hover effects

2. **`MonthlyChart.tsx`** - Wrapper component for different chart types using Recharts
   - Supports three chart types:
     - `pie`: Donut chart for estado distribution with labels showing percentage
     - `bar`: Vertical bar chart for categoria distribution
     - `horizontal-bar`: Horizontal bar chart for top usuarios and equipos
   - Color palette with 10 distinct colors
   - Estado-specific colors (PENDIENTE: amber, APROBADA: blue, RECHAZADA: red, ENTREGADO: violet, DEVUELTO: emerald)
   - Responsive chart container with proper tooltips and legends
   - Card wrapper with title and description

3. **`ExportButton.tsx`** - CSV export button component
   - Downloads CSV report for selected month/year
   - Uses `/api/reportes/csv` endpoint
   - Shows loading state during export
   - Displays month/year being exported on button

4. **`ReportesView.tsx`** - Main reports view component
   - Fetches data from `/api/reportes/mensual` endpoint
   - Displays:
     - **Stats Cards**: Total solicitudes, Completadas, Pendientes, Promedio días préstamo
     - **Pie Chart**: Estado de Solicitudes distribution
     - **Bar Chart**: Préstamos por Categoría
     - **Horizontal Bar Charts**: Top 10 Usuarios and Top 10 Equipos
   - Loading skeleton states
   - Empty state when no data available
   - Responsive grid layout (stacks on mobile)

5. **`DirectorDashboard.tsx`** - Main dashboard container
   - Sticky header with dashboard title and controls
   - **Month Selector**: Dropdown for selecting year (current year and 3 years back) and month (1-12)
   - **Refresh Button**: Reloads report data
   - **Export CSV Button**: Downloads report for selected period
   - Period indicator showing current selection
   - Responsive layout with proper spacing
   - Footer with system branding

**Fixed API Routes**:
- Updated `/api/reportes/mensual/route.ts` and `/api/reportes/csv/route.ts` to use correct auth imports:
  - Changed from `getSession` to `getSessionFromCookie`
  - Changed from `isAdminOrDirector` to `isAdmin && isDirector`
  - Fixed async/await issue (getSessionFromCookie is synchronous)

**Chart Features**:
- Estado de Solicitudes (PieChart): PENDIENTE, APROBADA, RECHAZADA, ENTREGADO, DEVUELTO, CANCELADA
- Préstamos por Categoría (BarChart): Proyector, Cámara, Micrófono, etc.
- Top 10 Usuarios (Horizontal BarChart): Users with most loan requests
- Top 10 Equipos (Horizontal BarChart): Most requested equipment

**Styling**:
- Professional dashboard look with clean white background
- Cards with shadows and rounded corners
- Color-coded stats (blue for totals, emerald for completed, amber for pending, violet for averages)
- Responsive design (grid stacks on mobile)
- Custom chart colors for visual consistency
