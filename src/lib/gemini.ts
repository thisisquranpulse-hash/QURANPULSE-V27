import { GoogleGenAI } from '@google/genai'

/**
 * Shared server-side Gemini client for text & grounding interactions.
 */
export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
})

/**
 * Dedicated server-side Gemini client on v1beta for TTS and audio transcription.
 */
export const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
})
