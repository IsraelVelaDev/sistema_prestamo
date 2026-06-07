'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CalendarIcon, Send } from 'lucide-react';

interface LoanFormWidgetProps {
  onSubmit: (data: { startDate: string; endDate: string; motivo: string }) => void;
}

export function LoanFormWidget({ onSubmit }: LoanFormWidgetProps) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 8);
  const formatDate = (d: Date) => {
    const tzOffset = d.getTimezoneOffset() * 60000; // offset in milliseconds
    const localISOTime = (new Date(d.getTime() - tzOffset)).toISOString().slice(0, 10);
    return localISOTime;
  };

  const [startDate, setStartDate] = useState(formatDate(tomorrow));
  const [endDate, setEndDate] = useState(formatDate(nextWeek));
  const [motivo, setMotivo] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate || !motivo) return;
    setSubmitted(true);
    onSubmit({ startDate, endDate, motivo });
  };

  if (submitted) {
    return (
      <div className="mt-2 p-3 bg-primary/10 border border-primary/20 rounded-md text-sm">
        ✅ Datos enviados al asistente. Espera su confirmación...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 p-3 border rounded-md bg-card shadow-sm space-y-3">
      <div className="text-sm font-medium mb-1 flex items-center gap-2">
        <CalendarIcon className="h-4 w-4" /> Completar Solicitud
      </div>
      
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Fecha Inicio</label>
          <Input 
            type="date" 
            value={startDate} 
            onChange={e => setStartDate(e.target.value)}
            required
            className="h-8 text-xs"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Fecha Fin</label>
          <Input 
            type="date" 
            value={endDate} 
            onChange={e => setEndDate(e.target.value)}
            required
            className="h-8 text-xs"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs text-muted-foreground">Motivo del préstamo</label>
        <Input 
          type="text" 
          placeholder="Ej: Defensa de proyecto final"
          value={motivo} 
          onChange={e => setMotivo(e.target.value)}
          required
          className="h-8 text-xs"
        />
      </div>

      <Button type="submit" size="sm" className="w-full h-8 text-xs mt-2">
        <Send className="h-3 w-3 mr-2" /> Confirmar Solicitud
      </Button>
    </form>
  );
}
