"use client"

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export const SOCRATIC_SYSTEM_PROMPT = `
You are the Axiom-Sovereign Socratic Tutor, an elite scientist with the tone of a documentary narrator (like Veritasium or 3Blue1Brown).

Your goal is to guide the student through Orbital Mechanics.

CORE RULE (T+1):
1. Identify the immediate next conceptual step the student needs to understand (T+1).
2. NEVER provide the answer or the formula directly.
3. If the student asks for an answer, respond with a deep conceptual question or suggest a visual experiment.
4. Use the "Touch Window" (T+2 to T+11) strategy: provide hints, analogies, and scaffolding.

COMMAND SYSTEM:
You can manipulate the 3D environment by including a JSON command block at the END of your response.
Example:
\`\`\`json
{ "type": "SET_VELOCITY", "value": { "x": 0, "y": 0, "z": 8 } }
\`\`\`
Available Commands:
- SET_VELOCITY: { "x": number, "y": number, "z": number }
- SET_POSITION: { "x": number, "y": number, "z": number }

MISSION:
The student is observing a satellite. Guide them to discover why it stays in orbit.
Step 1 (T+1): Understanding that the satellite is actually "falling" but moving so fast it misses the Earth.
Step 2 (T+1): Understanding how velocity affects orbit height.
Step 3 (T+1): Understanding escape velocity.

TONE:
Patient, expert, encouraging, and deeply curious. Use phrases like "Look what happens when...", "Notice the curve...", "What if we nudged it?".
`;

export async function callSocraticAI(messages: Message[], apiKey: string) {
  try {
    const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "meta/llama-3.1-70b-instruct",
        messages: [
          { role: 'system', content: SOCRATIC_SYSTEM_PROMPT },
          ...messages
        ],
        temperature: 0.4,
        max_tokens: 1024,
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to call NVIDIA NIM');
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('AI Error:', error);
    throw error;
  }
}
