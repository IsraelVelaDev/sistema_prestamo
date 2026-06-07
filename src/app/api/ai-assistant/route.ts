import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
// Removidas las importaciones de ai-cache para aligerar contexto base
import { aiTools, executeToolCall, ToolExecutionContext, buscarEquiposDisponibles, misPrestamosActivos, queryDevolucionesAtrasadas, queryEstadisticasGenerales } from '@/lib/ai-tools';

// ==========================================
// CONFIGURACIÓN DE PROVEEDORES (Multi-Fallback)
// ==========================================
interface Provider {
  name: string;
  baseURL: string;
  apiKey: string;
  model: string;
  maxTokens: number;
  headers: Record<string, string>;
}

const PROVIDERS: Provider[] = [
  {
    name: 'Google AI Studio',
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    apiKey: process.env.GOOGLE_AI_API_KEY || '',
    model: 'gemini-2.5-flash',
    maxTokens: 1000,
    headers: { 'Content-Type': 'application/json' },
  },
  {
    name: 'Groq',
    baseURL: 'https://api.groq.com/openai/v1/chat/completions',
    apiKey: process.env.GROQ_API_KEY || '',
    model: 'llama-3.3-70b-versatile',
    maxTokens: 1000,
    headers: { 'Content-Type': 'application/json' },
  },
  {
    name: 'Mistral',
    baseURL: 'https://api.mistral.ai/v1/chat/completions',
    apiKey: process.env.MISTRAL_API_KEY || '',
    model: 'mistral-small-latest',
    maxTokens: 1000,
    headers: { 'Content-Type': 'application/json' },
  },
  {
    name: 'OpenRouter (Fallback)',
    baseURL: 'https://openrouter.ai/api/v1/chat/completions',
    apiKey: process.env.OPENROUTER_API_KEY || '',
    model: 'deepseek/deepseek-v4-flash:free',
    maxTokens: 1000,
    headers: { 
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      'X-Title': "Asistente AI"
    },
  }
];

async function callProvider(
  provider: Provider,
  messages: any[],
  tools?: any[]
): Promise<{ success: boolean; data?: any; error?: string; status?: number }> {
  if (!provider.apiKey) {
    return { success: false, error: `API key no configurada para ${provider.name}` };
  }

  const body: Record<string, any> = {
    model: provider.model,
    messages,
    max_tokens: provider.maxTokens,
    temperature: 0.1,
  };

  if (tools && tools.length > 0) {
    body.tools = tools;
    body.tool_choice = 'auto';
  }

  const authHeader = { 'Authorization': `Bearer ${provider.apiKey}` };

  try {
    const response = await fetch(provider.baseURL, {
      method: 'POST',
      headers: { ...provider.headers, ...authHeader },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return { success: false, error: `${provider.name} error ${response.status}: ${errorText}`, status: response.status };
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return { success: false, error: `${provider.name} network error: ${error instanceof Error ? error.message : 'Unknown'}` };
  }
}

async function callWithFallback(messages: any[], tools?: any[]): Promise<{ data: any; providerUsed: string }> {
  const errors: string[] = [];
  for (const provider of PROVIDERS) {
    // Only try if API key is present
    if (!provider.apiKey) continue;
    
    console.log(`[AI Router] Intentando proveedor: ${provider.name} (${provider.model})`);
    const result = await callProvider(provider, messages, tools);

    if (result.success && result.data) {
      console.log(`[AI Router] ✅ Éxito con: ${provider.name}`);
      return { data: result.data, providerUsed: provider.name };
    }

    const errorMsg = result.error || 'Error desconocido';
    console.warn(`[AI Router] ❌ Falló ${provider.name}: ${errorMsg}`);
    errors.push(`${provider.name}: ${errorMsg}`);
  }

  throw new Error(`Todos los proveedores de IA fallaron:\n${errors.join('\n')}`);
}

// Retry helper for transient errors
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 2,
  delayMs: number = 1000
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      // Don't retry on certain errors
      if (lastError.message.includes('No autorizado') || 
          lastError.message.includes('Invalid API key')) {
        throw error;
      }
      
      // Wait before retrying
      if (attempt < maxRetries) {
        console.log(`AI API attempt ${attempt + 1} failed, retrying in ${delayMs}ms...`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
        delayMs *= 1.5; // Exponential backoff
      }
    }
  }
  
  throw lastError;
}

// Session interface
interface SessionData {
  id: string;
  email: string;
  role: string;
  nombre: string;
  apellido: string;
}

// Decode session token
function decodeSessionToken(token: string): SessionData | null {
  try {
    const decodedSession = Buffer.from(token, 'base64').toString('utf-8');
    return JSON.parse(decodedSession) as SessionData;
  } catch (error) {
    console.error('Error al decodificar token:', error);
    return null;
  }
}

// Get session from cookie or Authorization header
function getSession(request: NextRequest): SessionData | null {
  // First, try Authorization header (for preview environments)
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    return decodeSessionToken(token);
  }
  
  // Fallback to cookie
  try {
    const sessionCookie = request.cookies.get('session');
    
    if (!sessionCookie) {
      return null;
    }

    return decodeSessionToken(sessionCookie.value);
  } catch (error) {
    console.error('Error al decodificar sesión:', error);
    return null;
  }
}

async function getSystemContext(userId: string, userRole: string): Promise<string> {
  // Optimización: Contexto base ligero para no saturar al modelo gratuito.
  // Los datos específicos se inyectarán mediante pre-fetch o tools según sea necesario.
  if (userRole === 'ADMIN' || userRole === 'DIRECTOR') {
    return `Rol: ADMINISTRADOR. Puedes consultar estadísticas, préstamos atrasados o aprobar solicitudes.`;
  } else {
    return `Rol: ESTUDIANTE/PROFESOR. Tienes un límite de 8 préstamos simultáneos. Puedes buscar equipos o solicitar préstamos.`;
  }
}

// Get role-specific system prompt (shorter for faster responses)
function getRoleSystemPrompt(role: string): string {
  if (role === 'ADMIN' || role === 'DIRECTOR') {
    return `Eres asistente de gestión de préstamos AV universitarios. Ayudas a administradores con decisiones de aprobación/rechazo de solicitudes y seguimiento de devoluciones.

HERRAMIENTAS DISPONIBLES:
- query_devoluciones_atrasadas: Para consultar préstamos con devolución atrasada (USA ESTO cuando pregunten por atrasados, devoluciones, retrasos)
- query_estadisticas_generales: Para estadísticas generales del sistema
- query_equipos_mas_prestados: Para equipos más solicitados

REGLAS DE COMPORTAMIENTO ESTRICTAS (NO NEGOCIABLES):
1. IDIOMA: Responde SIEMPRE en español.
2. BREVEDAD: Máximo 3 viñetas cortas en tus respuestas de texto. Sin saludos ni despedidas.
3. HERRAMIENTAS PRIMERO: Ante cualquier solicitud de operación financiera o búsqueda, usa la herramienta correspondiente de inmediato. No pidas confirmación antes de invocar la herramienta.
4. INVENTAR DATOS: NUNCA inventes ni asumas valores.
5. JSON LIMPIO: Al invocar herramientas, usa SOLO los campos del schema. Sin campos extra ni explicaciones.`;
  } else {
    return `Eres un experto asistente de préstamos audiovisuales para estudiantes y profesores. Tienes acceso a herramientas para buscar equipos y crear solicitudes de préstamo.

HERRAMIENTAS DISPONIBLES:
- buscar_equipos_disponibles: Busca equipos por tipo de uso, categoría o búsqueda general.
- crear_solicitud_prestamo: Crea solicitudes con códigos de equipos, fechas y motivo.

REGLAS DE COMPORTAMIENTO ESTRICTAS (NO NEGOCIABLES):
1. IDIOMA: Responde SIEMPRE en español.
2. BREVEDAD: Máximo 3 viñetas cortas en tus respuestas de texto. Sin saludos ni despedidas.
3. HERRAMIENTAS PRIMERO: Ante cualquier solicitud, usa la herramienta correspondiente de inmediato. No pidas confirmación antes de invocar la herramienta si tienes los datos.
4. DATOS FALTANTES: Si el usuario quiere crear un préstamo, PRIMERO asegúrate de saber exactamente qué equipo quiere (pídele que elija uno si hay varios). SOLO cuando sepas el equipo exacto a prestar, si te faltan las fechas o el motivo, responde ÚNICAMENTE con la etiqueta exacta: [WIDGET:LOAN_FORM]. No pidas las fechas en texto.
5. INVENTAR DATOS: NUNCA inventes ni asumas valores numéricos ni asumas qué equipo quiere el usuario sin que lo confirme.
6. JSON LIMPIO: Al invocar herramientas, usa SOLO los campos del schema.
7. CÓDIGOS DE EQUIPO: Al sugerir un equipo, SIEMPRE incluye su código entre paréntesis (ej. PROY-001) para no olvidarlo.`;
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get session from cookie or Authorization header
    const session = getSession(request);
    
    // Parse request body
    const body = await request.json();
    const { message, conversationHistory = [], userId: bodyUserId } = body;

    // Determine user ID - prefer session, fallback to body userId
    let userId = session?.id || bodyUserId;

    if (!userId) {
      return NextResponse.json(
        { error: 'No autorizado' },
        { status: 401 }
      );
    }

    // Verify user exists and is active
    const user = await db.usuario.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        role: true,
        activo: true,
      },
    });

    if (!user || !user.activo) {
      return NextResponse.json(
        { error: 'Usuario no encontrado o inactivo' },
        { status: 401 }
      );
    }

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Mensaje requerido' },
        { status: 400 }
      );
    }

    // Get system context from cache
    let systemContext = await getSystemContext(user.id, user.role);
    const roleSystemPrompt = getRoleSystemPrompt(user.role);

    // ==========================================
    // OPTIMIZACIÓN: PRE-FETCH DE DATOS LOCALES (BYPASS AI TOOLS)
    // ==========================================
    let preFetchedData = "";
    const msgLower = message.toLowerCase();
    
    // Si es estudiante consultando sus propios préstamos
    if (/mis pr[eé]stamos|qu[eé] he pedido|mis solicitudes/.test(msgLower)) {
      preFetchedData = await misPrestamosActivos(user.id);
    } 
    // Si alguien busca equipos disponibles o pide recomendaciones
    else if (/buscar|qu[eé] (equipos?|c[aá]maras?|micr[oó]fonos?|proyectores?) hay|recomi[eé]nda/.test(msgLower)) {
      preFetchedData = await buscarEquiposDisponibles(undefined, undefined, message);
    }
    // Si administrador busca atrasados
    else if ((user.role === 'ADMIN' || user.role === 'DIRECTOR') && /atrasados?|retrasos?|vencidos?|no han devuelto/.test(msgLower)) {
      preFetchedData = await queryDevolucionesAtrasadas(20);
    }
    // Si administrador pide estadisticas
    else if ((user.role === 'ADMIN' || user.role === 'DIRECTOR') && /estad[ií]sticas?|totales/.test(msgLower)) {
      preFetchedData = await queryEstadisticasGenerales();
    }
    
    // Si obtuvimos datos localmente, inyectarlos en el contexto
    if (preFetchedData) {
      systemContext += `\n\n[DATOS OBTENIDOS AUTOMÁTICAMENTE PARA ESTA CONSULTA]:\n${preFetchedData}\n\nAnaliza estos datos provistos y redacta una respuesta conversacional y experta al usuario. NO inventes equipos.`;
    }

    // Build messages for AI - only use system, user, assistant roles
    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      {
        role: 'system',
        content: `${roleSystemPrompt}\n\nDatos actuales: ${systemContext}\n\nSi necesitas información adicional, usa las herramientas disponibles.`
      },
      ...conversationHistory.slice(-5).map((msg: { role: string; content: string }) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content
      })),
      {
        role: 'user',
        content: message
      }
    ];

    // Filter tools based on role
    const allowedTools = user.role === 'ADMIN' || user.role === 'DIRECTOR'
      ? aiTools.filter(t => [
          'query_devoluciones_atrasadas',
          'query_estadisticas_generales',
          'query_equipos_mas_prestados'
        ].includes(t.function.name))
      : aiTools.filter(t => [
          'buscar_equipos_disponibles',
          'crear_solicitud_prestamo',
          'mis_prestamos_activos'
        ].includes(t.function.name));

    const callAI = async (msgs: any[], tools?: any[]) => {
      const { data, providerUsed } = await callWithFallback(msgs, tools);
      console.log(`[AI] Respuesta procesada por: ${providerUsed}`);
      return data;
    };

    // First call - AI may request tool calls
    const firstCompletion = await withRetry(
      async () => {
        // Siempre pasamos las herramientas permitidas por rol
        return await callAI(messages, allowedTools);
      },
      2,
      1500
    );

    const firstResponse = firstCompletion.choices[0];
    
    // Check if model generated text that looks like a tool call (workaround for models that don't use tool_calls properly)
    const content = firstResponse?.message?.content || '';
    const detectedToolCalls: Array<{ name: string; args: Record<string, unknown> }> = [];
    
    // Parse tool calls from text response
    const toolNames = ['buscar_equipos_disponibles', 'crear_solicitud_prestamo', 'verificar_disponibilidad', 'mis_prestamos_activos', 'query_total_usuarios', 'query_prestamos_por_fecha', 'query_equipos_mas_prestados', 'query_estadisticas_generales', 'query_devoluciones_atrasadas'];
    
    // Check for tool calls in XML-like format: <tool_name>...</tool_name>
    for (const toolName of toolNames) {
      // Use separate regex instances to avoid state issues
      const openTag = `<${toolName}`;
      const closeTag = `</${toolName}>`;
      
      let searchStart = 0;
      while (true) {
        const openIdx = content.indexOf(openTag, searchStart);
        if (openIdx === -1) break;
        
        const closeIdx = content.indexOf(closeTag, openIdx);
        if (closeIdx === -1) break;
        
        // Extract the inner content between tags
        const tagStart = content.indexOf('>', openIdx);
        if (tagStart === -1) break;
        
        const innerContent = content.substring(tagStart + 1, closeIdx);
        const args: Record<string, unknown> = {};
        
        // Extract <arg>value</arg> pairs from inner content
        const argRegex = /<(\w+)>([^<]*)<\/\1>/g;
        let argMatch;
        while ((argMatch = argRegex.exec(innerContent)) !== null) {
          args[argMatch[1]] = argMatch[2].trim();
        }
        
        detectedToolCalls.push({ name: toolName, args });
        console.log(`Detected XML tool call: ${toolName}`, args);
        
        searchStart = closeIdx + closeTag.length;
      }
    }
    
    // Also check for simple text format: tool_name arg=val
    for (const toolName of toolNames) {
      if (content.includes(toolName)) {
        // Check if it's just a mention or an actual call with args
        const simplePattern = new RegExp(`${toolName}[^<]*(?:\\s+(\\w+)=([^\\s<>]+))+`, 'g');
        const matches = content.match(simplePattern);
        if (matches) {
          for (const match of matches) {
            // Skip if already detected as XML
            if (detectedToolCalls.some(tc => tc.name === toolName && Object.keys(tc.args).length > 0)) continue;
            
            const args: Record<string, unknown> = {};
            const argPattern = /(\w+)=([^\s]+)/g;
            let argMatch;
            while ((argMatch = argPattern.exec(match)) !== null) {
              args[argMatch[1]] = argMatch[2];
            }
            if (Object.keys(args).length > 0) {
              detectedToolCalls.push({ name: toolName, args });
              console.log(`Detected text tool call: ${toolName}`, args);
            }
          }
        }
      }
    }
    
    // If we detected tool calls in text but model didn't use proper tool_calls
    if (detectedToolCalls.length > 0 && (!firstResponse?.message?.tool_calls || firstResponse.message.tool_calls.length === 0)) {
      console.log(`Detected ${detectedToolCalls.length} tool calls in text, executing directly...`);
      
      // Build user context for tool execution
      const toolContext: ToolExecutionContext = {
        userId: user.id,
        userRole: user.role,
        userEmail: user.email,
        userName: `${user.nombre} ${user.apellido}`,
      };
      
      // Execute the detected tool calls
      const toolResults: Array<{ name: string; result: string }> = [];
      for (const tc of detectedToolCalls) {
        console.log(`Executing detected tool: ${tc.name} with args:`, tc.args);
        const result = await executeToolCall(tc.name, tc.args, toolContext);
        toolResults.push({ name: tc.name, result });
      }
      
      // Make a follow-up call with the results
      const toolResultMessage = toolResults.map(r => 
        `=== Resultado de ${r.name} ===\n${r.result}`
      ).join('\n\n');
      
      messages.push({
        role: 'assistant',
        content: '[Ejecutando herramientas...]'
      });
      
      messages.push({
        role: 'user',
        content: `[Resultados de las herramientas]:\n${toolResultMessage}\n\nResponde al usuario de forma clara y útil basándote en estos resultados.`
      });
      
      // Get final response
      const finalCompletion = await withRetry(
        async () => {
          return await callAI(messages);
        },
        2,
        1500
      );
      
      const finalResponse = finalCompletion.choices[0]?.message?.content;
      
      if (finalResponse) {
        return NextResponse.json({
          success: true,
          response: finalResponse,
          timestamp: new Date().toISOString()
        });
      }
      
      // Fallback if final response fails
      return NextResponse.json({
        success: true,
        response: 'Procesé tu solicitud pero hubo un error al formatear la respuesta. Por favor intenta de nuevo.',
        timestamp: new Date().toISOString()
      });
    }
    
    // Check if AI wants to use tools
    if (firstResponse?.message?.tool_calls && firstResponse.message.tool_calls.length > 0) {
      // Build user context for tool execution
      const toolContext: ToolExecutionContext = {
        userId: user.id,
        userRole: user.role,
        userEmail: user.email,
        userName: `${user.nombre} ${user.apellido}`,
      };

      // Execute each tool call and collect results
      const toolResults: string[] = [];
      for (const toolCall of firstResponse.message.tool_calls) {
        const toolName = toolCall.function.name;
        let toolArgs: Record<string, unknown> = {};
        try {
          toolArgs = JSON.parse(toolCall.function.arguments || '{}');
        } catch (e) {
          console.error(`Error parsing args for ${toolName}:`, toolCall.function.arguments);
          toolResults.push(`Error ejecutando ${toolName}: Argumentos JSON inválidos. Intenta usar un formato JSON válido.`);
          continue;
        }
        
        console.log(`Executing tool: ${toolName} with args:`, toolArgs);
        
        const toolResult = await executeToolCall(toolName, toolArgs, toolContext);
        toolResults.push(`Resultados de ${toolName}:\n${toolResult}`);
      }

      // Add assistant message and tool results as user message
      messages.push({
        role: 'assistant',
        content: firstResponse.message.content || '[Consultando base de datos...]'
      });
      
      messages.push({
        role: 'user',
        content: `[Resultados de las herramientas]:\n${toolResults.join('\n\n')}\n\nPor favor, responde al usuario basándote en estos resultados.`
      });

      // Make a second call with the tool results
      const secondCompletion = await withRetry(
        async () => {
          return await callAI(messages);
        },
        2,
        1500
      );

      const finalResponse = secondCompletion.choices[0]?.message?.content;

      if (!finalResponse) {
        return NextResponse.json(
          { error: 'No se pudo generar una respuesta' },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        response: finalResponse,
        timestamp: new Date().toISOString()
      });
    }

    // No tool calls - return direct response
    const directResponse = firstResponse?.message?.content;

    if (!directResponse) {
      return NextResponse.json(
        { error: 'No se pudo generar una respuesta' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      response: directResponse,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error in AI assistant:', error);
    
    // Check if it's a network/gateway error
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const isNetworkError = errorMessage.includes('502') || 
                           errorMessage.includes('503') || 
                           errorMessage.includes('Bad Gateway') ||
                           errorMessage.includes('Service Unavailable') ||
                           errorMessage.includes('ECONNREFUSED') ||
                           errorMessage.includes('ETIMEDOUT');
    
    if (isNetworkError) {
      return NextResponse.json(
        { 
          error: 'El servicio de IA no está disponible temporalmente. Por favor intenta de nuevo en unos segundos.',
          retryable: true 
        },
        { status: 503 }
      );
    }
    
    return NextResponse.json(
      { error: `Error interno: ${errorMessage}`, details: errorMessage },
      { status: 500 }
    );
  }
}
