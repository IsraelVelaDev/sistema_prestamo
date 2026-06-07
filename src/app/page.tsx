'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Toaster } from '@/components/ui/toaster';
import {
  LayoutDashboard,
  Package,
  FileText,
  Plus,
  LogOut,
  User,
  ChevronLeft,
  Loader2,
  Menu,
  Settings,
  RotateCcw,
  BarChart3,
  Monitor,
} from 'lucide-react';
import { useAuthStore, useUser, useIsAuthenticated, useToken } from '@/stores/auth-store';
import { LoginForm } from '@/components/auth/LoginForm';
import { UserDashboard } from '@/components/user/UserDashboard';
import { EquiposList } from '@/components/user/EquiposList';
import { EquipoDetailModal } from '@/components/user/EquipoDetailModal';
import { NuevaSolicitudForm } from '@/components/user/NuevaSolicitudForm';
import { MisSolicitudesList } from '@/components/user/MisSolicitudesList';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { EquiposManager } from '@/components/admin/EquiposManager';
import { SolicitudesManager } from '@/components/admin/SolicitudesManager';
import { DevolucionesManager } from '@/components/admin/DevolucionesManager';
import { DirectorDashboard } from '@/components/director/DirectorDashboard';
import { AIAssistantButton } from '@/components/ai-assistant/AIAssistantChat';
import type { Equipo, Role } from '@/types';

// ==========================================
// View Types
// ==========================================

type UserView = 'dashboard' | 'equipos' | 'solicitudes' | 'nueva-solicitud';
type AdminView = 'dashboard' | 'equipos' | 'solicitudes' | 'devoluciones';
type DirectorView = 'dashboard' | 'reportes';

// ==========================================
// Main Component
// ==========================================

export default function Home() {
  const user = useUser();
  const isAuthenticated = useIsAuthenticated();
  const token = useToken();
  const { logout } = useAuthStore();

  // User views state
  const [userView, setUserView] = useState<UserView>('dashboard');
  const [selectedEquipo, setSelectedEquipo] = useState<Equipo | null>(null);
  const [showEquipoModal, setShowEquipoModal] = useState(false);
  const [showNuevaSolicitud, setShowNuevaSolicitud] = useState(false);
  const [preselectedEquipo, setPreselectedEquipo] = useState<Equipo | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Admin views state
  const [adminView, setAdminView] = useState<AdminView>('dashboard');

  // Director views state
  const [directorView, setDirectorView] = useState<DirectorView>('dashboard');

  // Global state - start with isLoading false to show LoginForm immediately
  const [isLoading, setIsLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  // Check authentication on mount only
  useEffect(() => {
    let isMounted = true;
    
    const checkAuth = async () => {
      // Check if we already have auth state from localStorage (zustand persist)
      const stored = localStorage.getItem('auth-storage');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.state?.isAuthenticated && parsed.state?.user) {
            // Already authenticated from localStorage, no need to show loading
            if (isMounted) {
              setAuthChecked(true);
            }
            return;
          }
        } catch {
          // Ignore parse errors
        }
      }
      
      // No stored auth, just mark as checked
      if (isMounted) {
        setAuthChecked(true);
      }
      
      try {
        // Build headers with token if available
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
        };
        
        // Use token from the store (from localStorage)
        const stored = localStorage.getItem('auth-storage');
        let storedToken: string | null = null;
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            storedToken = parsed.state?.token;
          } catch {
            // Ignore parse errors
          }
        }
        
        if (storedToken) {
          headers['Authorization'] = `Bearer ${storedToken}`;
        }
        
        const response = await fetch('/api/auth/me', { headers });
        const data = await response.json();
        
        if (isMounted && response.ok && data.user) {
          useAuthStore.setState({
            user: data.user,
            isAuthenticated: true,
            isLoading: false,
          });
        }
      } catch (error) {
        console.error('Auth check failed:', error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
          setAuthChecked(true);
        }
      }
    };

    checkAuth();
    
    return () => {
      isMounted = false;
    };
  }, []); // Empty deps - only run once on mount

  // ==========================================
  // User Role Handlers
  // ==========================================

  const handleSelectEquipo = (equipo: Equipo) => {
    setSelectedEquipo(equipo);
    setShowEquipoModal(true);
  };

  const handleRequestEquipment = (equipo: Equipo) => {
    setPreselectedEquipo(equipo);
    setShowEquipoModal(false);
    setShowNuevaSolicitud(true);
    setUserView('nueva-solicitud');
  };

  const handleNewSolicitud = () => {
    setPreselectedEquipo(null);
    setShowNuevaSolicitud(true);
    setUserView('nueva-solicitud');
  };

  const handleFormSuccess = () => {
    setShowNuevaSolicitud(false);
    setPreselectedEquipo(null);
    setRefreshKey((k) => k + 1);
    setUserView('solicitudes');
  };

  const handleFormCancel = () => {
    setShowNuevaSolicitud(false);
    setPreselectedEquipo(null);
    setUserView('dashboard');
  };

  // ==========================================
  // Auth Handlers
  // ==========================================

  const handleLogout = async () => {
    await logout();
    // Clear auth state and let the component re-render naturally
    useAuthStore.setState({ user: null, isAuthenticated: false });
  };

  const getUserInitials = () => {
    if (!user) return 'U';
    return `${user.nombre.charAt(0)}${user.apellido.charAt(0)}`.toUpperCase();
  };

  const getRoleBadgeVariant = (role: Role) => {
    switch (role) {
      case 'ADMIN':
        return 'default';
      case 'DIRECTOR':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const getRoleLabel = (role: Role) => {
    switch (role) {
      case 'ADMIN':
        return 'Administrador';
      case 'DIRECTOR':
        return 'Director';
      default:
        return 'Usuario';
    }
  };

  // ==========================================
  // Loading State - Only show if explicitly checking auth with stored token
  // ==========================================

  // No loading state - render LoginForm immediately if not authenticated

  // ==========================================
  // Not Authenticated - Show Login
  // ==========================================

  if (!isAuthenticated || !user) {
    return <LoginForm />;
  }

  // ==========================================
  // Director Dashboard
  // ==========================================

  if (user.role === 'DIRECTOR') {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-violet-500/10 flex items-center justify-center">
                <BarChart3 className="h-5 w-5 text-violet-600" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-semibold">Reportes de Préstamos</h1>
                <p className="text-xs text-muted-foreground">Vista de Director</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Badge variant={getRoleBadgeVariant(user.role as Role)}>
                {getRoleLabel(user.role as Role)}
              </Badge>

              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                <Menu className="h-5 w-5" />
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-violet-500/10 text-violet-600 text-sm font-medium">
                        {getUserInitials()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {user.nombre} {user.apellido}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={handleLogout}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Cerrar Sesión
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1">
          <DirectorDashboard />
        </main>

        {/* Footer */}
        <footer className="border-t py-4 bg-muted/30">
          <div className="container text-center text-sm text-muted-foreground">
            Sistema de Control de Préstamos Audiovisuales © {new Date().getFullYear()}
          </div>
        </footer>

        <Toaster />

        {/* AI Assistant */}
        <AIAssistantButton userRole="DIRECTOR" />
      </div>
    );
  }

  // ==========================================
  // Admin Dashboard
  // ==========================================

  if (user.role === 'ADMIN') {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-semibold">Panel de Administración</h1>
                <p className="text-xs text-muted-foreground">Sistema de Préstamos AV</p>
              </div>
            </div>

            {/* Navigation - Desktop */}
            <nav className="hidden md:flex items-center gap-1">
              <Button
                variant={adminView === 'dashboard' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setAdminView('dashboard')}
              >
                <LayoutDashboard className="h-4 w-4 mr-2" />
                Inicio
              </Button>
              <Button
                variant={adminView === 'equipos' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setAdminView('equipos')}
              >
                <Monitor className="h-4 w-4 mr-2" />
                Equipos
              </Button>
              <Button
                variant={adminView === 'solicitudes' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setAdminView('solicitudes')}
              >
                <FileText className="h-4 w-4 mr-2" />
                Solicitudes
              </Button>
              <Button
                variant={adminView === 'devoluciones' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setAdminView('devoluciones')}
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Devoluciones
              </Button>
            </nav>

            <div className="flex items-center gap-3">
              <Badge variant={getRoleBadgeVariant(user.role as Role)}>
                {getRoleLabel(user.role as Role)}
              </Badge>

              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                <Menu className="h-5 w-5" />
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
                        {getUserInitials()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {user.nombre} {user.apellido}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-muted-foreground">
                    <User className="mr-2 h-4 w-4" />
                    Mi Perfil
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-muted-foreground">
                    <Settings className="mr-2 h-4 w-4" />
                    Configuración
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={handleLogout}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Cerrar Sesión
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <div className="md:hidden border-t p-2">
              <div className="flex flex-col gap-1">
                <Button
                  variant={adminView === 'dashboard' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="justify-start"
                  onClick={() => {
                    setAdminView('dashboard');
                    setMobileMenuOpen(false);
                  }}
                >
                  <LayoutDashboard className="h-4 w-4 mr-2" />
                  Inicio
                </Button>
                <Button
                  variant={adminView === 'equipos' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="justify-start"
                  onClick={() => {
                    setAdminView('equipos');
                    setMobileMenuOpen(false);
                  }}
                >
                  <Monitor className="h-4 w-4 mr-2" />
                  Equipos
                </Button>
                <Button
                  variant={adminView === 'solicitudes' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="justify-start"
                  onClick={() => {
                    setAdminView('solicitudes');
                    setMobileMenuOpen(false);
                  }}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Solicitudes
                </Button>
                <Button
                  variant={adminView === 'devoluciones' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="justify-start"
                  onClick={() => {
                    setAdminView('devoluciones');
                    setMobileMenuOpen(false);
                  }}
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Devoluciones
                </Button>
              </div>
            </div>
          )}
        </header>

        {/* Main Content */}
        <main className="flex-1 container py-6">
          {adminView === 'dashboard' && (
            <AdminDashboard onNavigate={(view) => setAdminView(view as AdminView)} />
          )}

          {adminView === 'equipos' && (
            <EquiposManager />
          )}

          {adminView === 'solicitudes' && (
            <SolicitudesManager />
          )}

          {adminView === 'devoluciones' && (
            <DevolucionesManager />
          )}
        </main>

        {/* Footer */}
        <footer className="border-t py-4 bg-muted/30">
          <div className="container text-center text-sm text-muted-foreground">
            Sistema de Control de Préstamos Audiovisuales © {new Date().getFullYear()}
          </div>
        </footer>

        <Toaster />

        {/* AI Assistant */}
        <AIAssistantButton userRole="ADMIN" />
      </div>
    );
  }

  // ==========================================
  // User Dashboard (Default)
  // ==========================================

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          {/* Logo and Title */}
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Package className="h-5 w-5 text-primary" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-lg font-semibold">Préstamos AV</h1>
              <p className="text-xs text-muted-foreground">Universidad</p>
            </div>
          </div>

          {/* Navigation - Desktop */}
          <nav className="hidden md:flex items-center gap-1">
            <Button
              variant={userView === 'dashboard' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setUserView('dashboard')}
            >
              <LayoutDashboard className="h-4 w-4 mr-2" />
              Inicio
            </Button>
            <Button
              variant={userView === 'equipos' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setUserView('equipos')}
            >
              <Package className="h-4 w-4 mr-2" />
              Equipos
            </Button>
            <Button
              variant={userView === 'solicitudes' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setUserView('solicitudes')}
            >
              <FileText className="h-4 w-4 mr-2" />
              Mis Solicitudes
            </Button>
          </nav>

          {/* User Menu */}
          <div className="flex items-center gap-3">
            <Badge variant={getRoleBadgeVariant(user.role as Role)}>
              {getRoleLabel(user.role as Role)}
            </Badge>

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <Menu className="h-5 w-5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {user.nombre} {user.apellido}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-muted-foreground">
                  <User className="mr-2 h-4 w-4" />
                  Mi Perfil
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={handleLogout}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Cerrar Sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t p-2">
            <div className="flex flex-col gap-1">
              <Button
                variant={userView === 'dashboard' ? 'secondary' : 'ghost'}
                size="sm"
                className="justify-start"
                onClick={() => {
                  setUserView('dashboard');
                  setMobileMenuOpen(false);
                }}
              >
                <LayoutDashboard className="h-4 w-4 mr-2" />
                Inicio
              </Button>
              <Button
                variant={userView === 'equipos' ? 'secondary' : 'ghost'}
                size="sm"
                className="justify-start"
                onClick={() => {
                  setUserView('equipos');
                  setMobileMenuOpen(false);
                }}
              >
                <Package className="h-4 w-4 mr-2" />
                Equipos
              </Button>
              <Button
                variant={userView === 'solicitudes' ? 'secondary' : 'ghost'}
                size="sm"
                className="justify-start"
                onClick={() => {
                  setUserView('solicitudes');
                  setMobileMenuOpen(false);
                }}
              >
                <FileText className="h-4 w-4 mr-2" />
                Mis Solicitudes
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 container py-6">
        {/* Dashboard View */}
        {userView === 'dashboard' && (
          <UserDashboard onNewSolicitud={handleNewSolicitud} />
        )}

        {/* Equipos View */}
        {userView === 'equipos' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Equipos Disponibles</h2>
                <p className="text-muted-foreground">
                  Explora el catálogo de equipos audiovisuales disponibles
                </p>
              </div>
            </div>
            <EquiposList onSelectEquipo={handleSelectEquipo} />
          </div>
        )}

        {/* Solicitudes View */}
        {userView === 'solicitudes' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Mis Solicitudes</h2>
                <p className="text-muted-foreground">
                  Revisa el estado de tus solicitudes de préstamo
                </p>
              </div>
              <Button onClick={handleNewSolicitud}>
                <Plus className="h-4 w-4 mr-2" />
                Nueva Solicitud
              </Button>
            </div>
            <MisSolicitudesList key={refreshKey} />
          </div>
        )}

        {/* Nueva Solicitud View */}
        {userView === 'nueva-solicitud' && (
          <div className="space-y-6 max-w-2xl mx-auto">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setShowNuevaSolicitud(false);
                  setPreselectedEquipo(null);
                  setUserView('dashboard');
                }}
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Nueva Solicitud</h2>
                <p className="text-muted-foreground">
                  Completa el formulario para solicitar un préstamo
                </p>
              </div>
            </div>
            <NuevaSolicitudForm
              preselectedEquipo={preselectedEquipo}
              onSuccess={handleFormSuccess}
              onCancel={handleFormCancel}
            />
          </div>
        )}
      </main>

      {/* Equipment Detail Modal */}
      <EquipoDetailModal
        equipo={selectedEquipo}
        open={showEquipoModal}
        onClose={() => setShowEquipoModal(false)}
        onRequestEquipment={handleRequestEquipment}
      />

      {/* Footer */}
      <footer className="border-t py-4 bg-muted/30">
        <div className="container text-center text-sm text-muted-foreground">
          Sistema de Control de Préstamos Audiovisuales © {new Date().getFullYear()}
        </div>
      </footer>

      {/* Toast notifications */}
      <Toaster />

      {/* AI Assistant */}
      <AIAssistantButton userRole="USER" />
    </div>
  );
}
