"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FileText,
  RotateCcw,
  PlusCircle,
  BarChart3,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuthStore, useUser, isAdmin, isDirector, isUser } from "@/stores/auth-store";
import { Role } from "@/types";

// ==========================================
// Types
// ==========================================

interface SidebarProps {
  isMobile?: boolean;
  onClose?: () => void;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  roles: Role[];
}

// ==========================================
// Navigation Items
// ==========================================

const navItems: NavItem[] = [
  // Admin items
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: [Role.ADMIN, Role.DIRECTOR],
  },
  {
    href: "/equipos",
    label: "Equipos",
    icon: Package,
    roles: [Role.ADMIN, Role.USER],
  },
  {
    href: "/solicitudes",
    label: "Solicitudes",
    icon: FileText,
    roles: [Role.ADMIN],
  },
  {
    href: "/devoluciones",
    label: "Devoluciones",
    icon: RotateCcw,
    roles: [Role.ADMIN],
  },
  // User items
  {
    href: "/mis-solicitudes",
    label: "Mis Solicitudes",
    icon: FileText,
    roles: [Role.USER],
  },
  {
    href: "/nueva-solicitud",
    label: "Nueva Solicitud",
    icon: PlusCircle,
    roles: [Role.USER],
  },
  // Director items
  {
    href: "/reportes",
    label: "Reportes",
    icon: BarChart3,
    roles: [Role.DIRECTOR],
  },
];

// ==========================================
// Sidebar Component
// ==========================================

export function Sidebar({ isMobile = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const user = useUser();
  const { logout } = useAuthStore();
  const [collapsed, setCollapsed] = React.useState(false);

  const handleLogout = async () => {
    await logout();
    window.location.href = "/login";
  };

  const getInitials = () => {
    if (!user) return "U";
    return `${user.nombre.charAt(0)}${user.apellido.charAt(0)}`.toUpperCase();
  };

  const getRoleLabel = () => {
    if (!user) return "";
    switch (user.role) {
      case Role.ADMIN:
        return "Administrador";
      case Role.USER:
        return "Usuario";
      case Role.DIRECTOR:
        return "Director";
      default:
        return "";
    }
  };

  // Filter nav items based on user role
  const filteredNavItems = user
    ? navItems.filter((item) => item.roles.includes(user.role))
    : [];

  const handleNavClick = () => {
    if (isMobile && onClose) {
      onClose();
    }
  };

  // Mobile version - simpler layout
  if (isMobile) {
    return (
      <div className="flex h-full flex-col bg-background">
        {/* User Info */}
        <div className="flex items-center gap-3 border-b p-4">
          <Avatar className="h-10 w-10">
            <AvatarFallback className="bg-primary text-primary-foreground">
              {getInitials()}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <span className="font-medium">
              {user?.nombre} {user?.apellido}
            </span>
            <span className="text-xs text-muted-foreground">{getRoleLabel()}</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="space-y-1">
            {filteredNavItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={handleNavClick}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className="border-t p-4">
          <Button
            variant="ghost"
            className="w-full justify-start text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={handleLogout}
          >
            <LogOut className="mr-2 h-4 w-4" />
            Cerrar Sesión
          </Button>
        </div>
      </div>
    );
  }

  // Desktop version - collapsible sidebar
  return (
    <div
      className={cn(
        "flex h-full flex-col border-r bg-background transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Collapse Toggle */}
      <div className="flex items-center justify-end p-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="h-8 w-8"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* User Info */}
      {!collapsed && (
        <div className="flex items-center gap-3 px-4 pb-4">
          <Avatar className="h-10 w-10">
            <AvatarFallback className="bg-primary text-primary-foreground">
              {getInitials()}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col overflow-hidden">
            <span className="truncate font-medium text-sm">
              {user?.nombre} {user?.apellido}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {getRoleLabel()}
            </span>
          </div>
        </div>
      )}

      {collapsed && (
        <div className="flex justify-center pb-4">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
              {getInitials()}
            </AvatarFallback>
          </Avatar>
        </div>
      )}

      <Separator />

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-2">
        <ul className="space-y-1">
          {filteredNavItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                    collapsed && "justify-center px-2"
                  )}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="border-t p-2">
        {collapsed ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            className="w-full text-red-600 hover:bg-red-50 hover:text-red-700"
            title="Cerrar Sesión"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            variant="ghost"
            className="w-full justify-start text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={handleLogout}
          >
            <LogOut className="mr-2 h-4 w-4" />
            Cerrar Sesión
          </Button>
        )}
      </div>
    </div>
  );
}
