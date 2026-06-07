"use client";

import * as React from "react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

// ==========================================
// Types
// ==========================================

interface AppLayoutProps {
  children: React.ReactNode;
  showSidebar?: boolean;
}

// ==========================================
// App Layout Component
// ==========================================

export function AppLayout({ children, showSidebar = true }: AppLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header - Sticky */}
      <Header />

      {/* Main Content Area */}
      <div className="flex-1 flex">
        {/* Sidebar - Desktop Only */}
        {showSidebar && (
          <aside className="hidden md:block">
            <Sidebar />
          </aside>
        )}

        {/* Main Content */}
        <main className="flex-1 overflow-auto">
          <div className="container mx-auto p-4 md:p-6">
            {children}
          </div>
        </main>
      </div>

      {/* Footer - Sticky */}
      <footer className="border-t bg-background py-4">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>
            © {new Date().getFullYear()} Sistema de Préstamos de Equipos Audiovisuales
          </p>
          <p className="mt-1">
            Universidad - Todos los derechos reservados
          </p>
        </div>
      </footer>
    </div>
  );
}

// ==========================================
// Simple Layout (No Sidebar)
// ==========================================

export function SimpleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header - Sticky */}
      <Header />

      {/* Main Content */}
      <main className="flex-1">
        <div className="container mx-auto p-4 md:p-6">
          {children}
        </div>
      </main>

      {/* Footer - Sticky */}
      <footer className="border-t bg-background py-4">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>
            © {new Date().getFullYear()} Sistema de Préstamos de Equipos Audiovisuales
          </p>
          <p className="mt-1">
            Universidad - Todos los derechos reservados
          </p>
        </div>
      </footer>
    </div>
  );
}
