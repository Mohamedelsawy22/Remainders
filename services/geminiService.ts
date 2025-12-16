import { GoogleGenAI, Type } from "@google/genai";
import { Theme, GeminiFeedbackResponse } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const modelId = "gemini-2.5-flash";

export const fetchNewTheme = async (): Promise<Theme> => {
  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: "Generate a fun, kid-friendly theme for a math division game. Return JSON.",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "Theme name e.g. Space Mission" },
            itemEmoji: { type: Type.STRING, description: "A single emoji for the items to divide e.g. 🚀" },
            groupEmoji: { type: Type.STRING, description: "A single emoji for the containers e.g. 🪐" },
            itemName: { type: Type.STRING, description: "Plural name of items e.g. rockets" },
            groupName: { type: Type.STRING, description: "Plural name of containers e.g. planets" },
            bgColor: { type: Type.STRING, description: "Tailwind background color class e.g. bg-slate-900" },
            accentColor: { type: Type.STRING, description: "Tailwind text color class for emphasis e.g. text-indigo-400" },
          },
          required: ["name", "itemEmoji", "groupEmoji", "itemName", "groupName", "bgColor", "accentColor"]
        },
        systemInstruction: "You are a creative game designer. Create themes appealing to kids (animals, space, pirates, sweets). Avoid white backgrounds. Use Tailwind CSS color classes for backgrounds (e.g. bg-blue-50, bg-purple-100, etc) and matching accent colors."
      }
    });

    const theme = JSON.parse(response.text || "{}");
    return {
      id: crypto.randomUUID(),
      ...theme
    };
  } catch (error) {
    console.error("Gemini Theme Error:", error);
    // Fallback theme
    return {
      id: "default",
      name: "Cookie Jar",
      itemEmoji: "🍪",
      groupEmoji: "🫙",
      itemName: "cookies",
      groupName: "jars",
      bgColor: "bg-orange-50",
      accentColor: "text-orange-600"
    };
  }
};

export const getSmartFeedback = async (
  dividend: number,
  divisor: number,
  itemsInGroups: number[],
  itemsInPool: number
): Promise<GeminiFeedbackResponse> => {
  const isCorrect = itemsInGroups.every(count => count === itemsInGroups[0]) && itemsInPool < divisor && itemsInGroups.reduce((a,b) => a+b, 0) + itemsInPool === dividend;
  
  const prompt = `
    Math Problem: ${dividend} ÷ ${divisor}.
    Student's State:
    - Items in each group: [${itemsInGroups.join(", ")}]
    - Items left over (remainder): ${itemsInPool}
    
    Goal: Divide equally with correct remainder.
    
    Analyze the student's attempt.
    If correct, give a short, high-energy congratulation (under 10 words).
    If incorrect, give a 1-sentence hint tailored to the specific mistake.
    Common mistakes to check for:
    1. Unequal groups.
    2. Remainder is too large (>= divisor), meaning they could have shared more.
    3. Groups are equal, but they just haven't finished distributing (too many in pool).
    
    Speak like a friendly robot tutor.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            message: { type: Type.STRING },
            isEncouraging: { type: Type.BOOLEAN }
          }
        }
      }
    });
    
    return JSON.parse(response.text || "{}");
  } catch (error) {
    return {
      message: isCorrect ? "Awesome job!" : "Not quite, try making the groups equal!",
      isEncouraging: true
    };
  }
};