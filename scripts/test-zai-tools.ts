import ZAI from 'z-ai-web-dev-sdk';

async function main() {
  const zai = await ZAI.create();
  
  // Test basic completion first
  const completion = await zai.chat.completions.create({
    messages: [
      { role: 'system', content: 'You are a helpful assistant.' },
      { role: 'user', content: 'Say hello in Spanish' }
    ],
    thinking: { type: 'disabled' }
  });
  
  console.log('Basic completion:', completion.choices[0]?.message?.content);
  
  // Check if tools are supported
  const toolsTest = await zai.chat.completions.create({
    messages: [
      { role: 'system', content: 'You have access to tools. Use them when needed.' },
      { role: 'user', content: 'What is 2+2? Use the calculator tool if available.' }
    ],
    tools: [
      {
        type: 'function' as const,
        function: {
          name: 'calculator',
          description: 'Perform calculations',
          parameters: {
            type: 'object' as const,
            properties: {
              expression: { type: 'string' as const }
            },
            required: ['expression']
          }
        }
      }
    ],
    tool_choice: 'auto',
    thinking: { type: 'disabled' }
  });
  
  console.log('Tools test response:', JSON.stringify(toolsTest.choices[0]?.message, null, 2));
}

main().catch(console.error);
