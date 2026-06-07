import ZAI from 'z-ai-web-dev-sdk';

async function main() {
  const zai = await ZAI.create();
  
  const tools = [
    {
      type: 'function' as const,
      function: {
        name: 'buscar_equipos_disponibles',
        description: 'Busca equipos disponibles por tipo de uso o categoria. Retorna lista de equipos con sus codigos.',
        parameters: {
          type: 'object' as const,
          properties: {
            tipo_uso: {
              type: 'string' as const,
              enum: ['presentacion', 'grabacion_video', 'podcast', 'streaming', 'computo']
            }
          },
          required: []
        }
      }
    }
  ];

  const response = await zai.chat.completions.create({
    messages: [
      { 
        role: 'system', 
        content: 'Eres un asistente de préstamos de equipos. Tienes acceso a la función buscar_equipos_disponibles. Cuando te pidan buscar equipos, DEBES llamar a la función usando el mecanismo de function calling, NO escribas el texto de la función.' 
      },
      { 
        role: 'user', 
        content: 'Busca equipos para podcast' 
      }
    ],
    tools,
    tool_choice: 'auto',
    thinking: { type: 'disabled' }
  });
  
  console.log('Full response:', JSON.stringify(response, null, 2));
  console.log('\nTool calls:', response.choices[0]?.message?.tool_calls);
  console.log('\nContent:', response.choices[0]?.message?.content);
}

main().catch(console.error);
