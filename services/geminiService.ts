
import { GoogleGenAI } from "@google/genai";

export const generateImageMetadata = async (imageUrls: string[]): Promise<string> => {
  try {
    // Correctly initialize the GoogleGenAI client using the API key from environment variables.
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Use ai.models.generateContent directly to perform the text task with the specified model and prompt.
    // 'gemini-3-flash-preview' is selected for this basic text summarization/creative task.
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `I am stitching ${imageUrls.length} images together. Suggest a creative filename (one phrase, no extension) for this collage. Keep it short and cool.`,
    });

    // The 'text' property on the response object is used directly as a string property, not a method.
    return response.text?.trim().replace(/['"]/g, '') || "stitched_collage";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "stitched_collage";
  }
};
