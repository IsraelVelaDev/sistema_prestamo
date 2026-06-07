
const fetch = globalThis.fetch;

async function test() {
  const payload = {
    model: "meta-llama/llama-3.2-3b-instruct:free",
    messages: [{ role: "user", content: "Hola" }],
    tools: [
      {
        type: "function",
        function: {
          name: "test_tool",
          description: "Test tool",
          parameters: { type: "object", properties: {}, required: [] }
        }
      }
    ],
    tool_choice: "auto"
  };

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "Test AI"
      },
      body: JSON.stringify(payload)
    });
    
    console.log("Status:", res.status);
    const text = await res.text();
    console.log("Response:", text);
  } catch (err) {
    console.error("Fetch error:", err);
  }
}
test();
