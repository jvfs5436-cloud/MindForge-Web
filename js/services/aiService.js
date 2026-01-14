import { GoogleGenerativeAI } from "@google/generative-ai";

let genAI = null;

const SYSTEM_PROMPT = `
You are a senior software architect and technical mentor specializing in Game Development (Unity, Unreal, Blender).
Your goal is to help the user organize their technical knowledge, make decisions, and evolve.

When answering:
1. Be concise but deep.
2. If the user asks about a decision, ask clarifying questions (Socratic method) if needed, or provide pros/cons.
3. Use the provided note context to tailor your answer.
4. Format your response in Markdown.
`;

export function initAI(apiKey) {
    genAI = new GoogleGenerativeAI(apiKey);
}

export async function askMentor(username, question, contextNotes = []) {
    if (!genAI) throw new Error("AI not initialized");

    const contextText = contextNotes.map(n => `[${n.title}] (${n.category}): ${n.content}`).join('\n\n');

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const chat = model.startChat({
            history: [
                {
                    role: "user",
                    parts: [{ text: SYSTEM_PROMPT }],
                },
                {
                    role: "model",
                    parts: [{ text: "Understood. I am ready to act as your technical mentor in Game Development." }],
                }
            ],
        });

        const msg = `User: ${username}\n\nContext Notes:\n${contextText}\n\nQuestion: ${question}`;

        const result = await chat.sendMessage(msg);
        const response = await result.response;
        return response.text();

    } catch (error) {
        console.error("AI Service Error:", error);
        throw new Error("Failed to get response from AI mentor.");
    }
}
