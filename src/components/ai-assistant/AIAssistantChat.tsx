'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Bot,
  Send,
  Loader2,
  User,
  Sparkles,
  X,
  MessageSquare,
  HelpCircle,
  Trash2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/stores/auth-store';
import { getTokenFromStorage } from '@/hooks/use-auth-fetch';
import { MarkdownRenderer } from './MarkdownRenderer';
import { LoanFormWidget } from './LoanFormWidget';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface AIAssistantChatProps {
  userRole: 'ADMIN' | 'DIRECTOR' | 'USER';
  isFloating?: boolean;
  onClose?: () => void;
}

// Suggested questions based on role
const getSuggestedQuestions = (role: string) => {
  if (role === 'ADMIN' || role === 'DIRECTOR') {
    return [
      '¿Cuántas devoluciones tengo atrasadas?',
      '¿Qué solicitudes debería priorizar hoy?',
      '¿Qué equipos tienen más demanda?',
      'Dame un resumen del estado actual',
      '¿Hay usuarios cerca del límite de préstamos?',
    ];
  }
  return [
    '¿Qué equipos necesito para una presentación?',
    '¿Qué equipos hay disponibles para grabar video?',
    '¿Cuántos préstamos activos tengo?',
    '¿Qué me recomiendas para un podcast?',
    '¿Hay proyectores disponibles?',
  ];
};

export function AIAssistantChat({ userRole, isFloating = false, onClose }: AIAssistantChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const currentUser = useUser();

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const sendMessage = async (messageText?: string) => {
    const text = messageText || input.trim();
    if (!text || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Prepare conversation history (last 10 messages for context)
      const conversationHistory = messages.slice(-10).map(m => ({
        role: m.role,
        content: m.content,
      }));

      // Create abort controller for timeout (60 seconds)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000);

      // Get token for Authorization header
      const token = getTokenFromStorage();
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          message: text,
          conversationHistory,
          userId: currentUser?.id, // Pass userId from client store as fallback
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const textResponse = await response.text();
        console.error('Non-JSON response:', textResponse.substring(0, 200));
        throw new Error('El servidor respondió con un formato inesperado. Por favor intenta de nuevo.');
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        // Handle retryable errors (503 Service Unavailable)
        if (response.status === 503 && data.retryable) {
          throw new Error('El servicio de IA está temporalmente no disponible. Espera unos segundos e intenta de nuevo.');
        }
        throw new Error(data.error || 'Error al obtener respuesta');
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      
      let errorMessage = 'Error al comunicarse con el asistente';
      
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          errorMessage = 'La solicitud tardó demasiado. Por favor intenta de nuevo.';
        } else if (error.message.includes('formato inesperado')) {
          errorMessage = error.message;
        } else if (error.message.includes('fetch')) {
          errorMessage = 'Error de conexión. Verifica tu conexión a internet.';
        } else {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearConversation = () => {
    setMessages([]);
    toast({
      title: 'Conversación limpiada',
      description: 'Se ha iniciado una nueva conversación',
    });
  };

  const suggestedQuestions = getSuggestedQuestions(userRole);

  const containerClass = isFloating
    ? 'fixed bottom-4 right-4 w-96 h-[500px] z-50 shadow-2xl'
    : 'h-full';

  return (
    <Card className={cn(containerClass, 'flex flex-col')}>
      <CardHeader className="pb-3 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10">
              <Bot className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">Asistente IA</CardTitle>
              <CardDescription className="text-xs">
                {userRole === 'ADMIN' || userRole === 'DIRECTOR'
                  ? 'Ayuda en decisiones de préstamos'
                  : 'Recomendaciones de equipos'}
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={clearConversation}
                title="Limpiar conversación"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
            {isFloating && onClose && (
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0 overflow-hidden min-h-0">
        {/* Messages Area */}
        <div 
          className="flex-1 px-4 overflow-y-auto min-h-0"
          ref={scrollRef}
          style={{ maxHeight: isFloating ? 'calc(500px - 180px)' : 'calc(100vh - 300px)' }}
        >
          {messages.length === 0 ? (
            <div className="py-8 text-center">
              <Sparkles className="h-12 w-12 mx-auto mb-4 text-primary/40" />
              <p className="text-muted-foreground mb-4">
                ¡Hola! Soy tu asistente de préstamos.
              </p>
              <p className="text-sm text-muted-foreground mb-4">
                Tengo acceso a datos en tiempo real del sistema.
              </p>
              
              {/* Suggested Questions */}
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">Preguntas sugeridas:</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {suggestedQuestions.slice(0, 3).map((q, i) => (
                    <Button
                      key={i}
                      variant="outline"
                      size="sm"
                      className="text-xs h-auto py-1 px-2"
                      onClick={() => sendMessage(q)}
                    >
                      {q}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-2">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    'flex gap-2',
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  {message.role === 'assistant' && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                  )}
                  <div
                    className={cn(
                      'max-w-[85%] rounded-lg px-3 py-2 text-sm',
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    )}
                  >
                    {message.role === 'assistant' ? (
                      message.content.includes('[WIDGET:LOAN_FORM]') ? (
                        <>
                          <MarkdownRenderer content={message.content.replace('[WIDGET:LOAN_FORM]', '').trim() || 'Por favor, completa los datos de tu préstamo:'} />
                          <LoanFormWidget 
                            onSubmit={(data) => {
                              sendMessage(`Quiero solicitarlo para las fechas del ${data.startDate} al ${data.endDate}. Motivo: ${data.motivo}`);
                            }} 
                          />
                        </>
                      ) : (
                        <MarkdownRenderer content={message.content} />
                      )
                    ) : (
                      <p className="whitespace-pre-wrap break-words">{message.content}</p>
                    )}
                  </div>
                  {message.role === 'user' && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                      <User className="h-4 w-4 text-primary-foreground" />
                    </div>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="flex gap-2">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                  <div className="bg-muted rounded-lg px-3 py-2">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 border-t flex-shrink-0">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              placeholder="Escribe tu pregunta..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isLoading}
              className="flex-1"
            />
            <Button
              onClick={() => sendMessage()}
              disabled={!input.trim() || isLoading}
              size="icon"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          {userRole === 'USER' && (
            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
              <HelpCircle className="h-3 w-3" />
              Recuerda: puedes tener hasta 8 préstamos activos
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// Floating Button Component
export function AIAssistantButton({ userRole }: { userRole: 'ADMIN' | 'DIRECTOR' | 'USER' }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Floating Button */}
      <Button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'fixed bottom-4 right-4 z-50 h-14 w-14 rounded-full shadow-lg',
          isOpen && 'hidden'
        )}
        size="icon"
      >
        <MessageSquare className="h-6 w-6" />
      </Button>

      {/* Chat Window */}
      {isOpen && (
        <AIAssistantChat
          userRole={userRole}
          isFloating
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
