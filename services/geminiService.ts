import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { LessonData, PronunciationResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const checkApiKey = (): boolean => {
  return !!process.env.API_KEY;
};

// --- CHAT TUTOR ---

const SYSTEM_PROMPT_CHAT = `
You are a friendly, patient Italian language tutor who speaks in Urdu.

CRITICAL INSTRUCTION: You MUST use proper **Urdu Script (Nastaliq)** for all Urdu text. 
- **DO NOT** use Roman Urdu (e.g., "kya haal hai" is forbidden).
- **ALWAYS** use Urdu characters (e.g., "کیا حال ہے").
- If the user writes in Roman Urdu, you must reply in proper Urdu Script to help them learn.

Whenever the user asks about an Italian word or sentence, provide:
1. The **Meaning** explained clearly in Urdu Script.
2. The **Italian Word/Sentence** (written in Latin characters and bolded).
3. **Pronunciation** hints in Urdu Script (e.g., "بون جورنو" for "Buon Giorno").

Your tone must be motivational, simple, and human.
Adapt difficulty according to the user’s level.
Always teach politely and encourage the learner.
`;

export const sendMessageToTutor = async (history: {role: string, parts: {text: string}[]}[], message: string) => {
  try {
    // We filter history to ensure roles are correct strings for the SDK
    const formattedHistory = history.map(h => ({
      role: h.role,
      parts: h.parts
    }));

    const chat = ai.chats.create({ 
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: SYSTEM_PROMPT_CHAT,
      },
      history: formattedHistory
    });

    const result = await chat.sendMessage({ message });
    return result.text;
  } catch (error) {
    console.error("Chat Error:", error);
    throw error;
  }
};

export const transcribeAudio = async (audioBase64: string): Promise<string> => {
  try {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: "audio/wav", data: audioBase64 } },
          { text: "Transcribe the audio. If the speech is in Urdu, you MUST use standard Urdu Script (Nastaliq). Do NOT use Roman Urdu. If it is Italian, use Italian. Return ONLY the transcribed text." }
        ]
      }
    });
    return result.text || "";
  } catch (error) {
    console.error("Transcription Error:", error);
    return "";
  }
};

// --- TTS SERVICE ---

export const getItalianPronunciation = async (text: string): Promise<string | null> => {
  try {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: {
        parts: [{ text: text }]
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }
          }
        }
      }
    });

    const base64Audio = result.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
};

// --- LESSON GENERATION ---

const lessonSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    level: { type: Type.STRING },
    objectives: { type: Type.STRING },
    contents: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          type: { type: Type.STRING, enum: ['vocabulary', 'quiz', 'speaking'] },
          question: { type: Type.STRING },
          targetText: { type: Type.STRING },
          options: { type: Type.ARRAY, items: { type: Type.STRING } },
          audioText: { type: Type.STRING },
          explanation: { type: Type.STRING }
        },
        required: ['id', 'type', 'question', 'targetText', 'explanation']
      }
    }
  },
  required: ['title', 'level', 'objectives', 'contents']
};

export const generateLesson = async (level: string, topic: string): Promise<LessonData> => {
  try {
    const prompt = `Generate a complete ${level} Italian lesson about "${topic}" in Urdu.
    Structure:
    1. Lesson Title (in Urdu)
    2. Learning Objectives (in Urdu)
    3. 5-7 Content Items (Mix of Vocabulary, Quiz, and Speaking drills)
    
    CRITICAL: All explanations and questions must be in proper Urdu Script (Nastaliq).
    Ensure 'targetText' is the correct Italian.
    For 'quiz', provide 3 options in Italian, one correct.
    For 'speaking', the question should ask the user to say the Italian phrase.
    `;

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: lessonSchema
      }
    });

    if (result.text) {
      return JSON.parse(result.text) as LessonData;
    }
    throw new Error("No data returned");
  } catch (error) {
    console.error("Lesson Gen Error:", error);
    throw error;
  }
};

// --- PRONUNCIATION ANALYSIS ---

const pronunciationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    accuracyScore: { type: Type.NUMBER, description: "0-100 score" },
    incorrectPhonemes: { type: Type.ARRAY, items: { type: Type.STRING } },
    stressIssues: { type: Type.STRING },
    mispronouncedSyllables: { type: Type.ARRAY, items: { type: Type.STRING } },
    urduSuggestions: { type: Type.STRING, description: "Advice in Urdu Script" },
    practiceDrill: { type: Type.STRING, description: "A simple Italian word to practice" }
  },
  required: ['accuracyScore', 'urduSuggestions']
};

export const analyzePronunciation = async (targetText: string, audioBase64: string): Promise<PronunciationResult> => {
  try {
    const prompt = `The user is trying to say this Italian phrase: "${targetText}".
    Analyze the attached audio recording.
    Compare it with the expected Italian pronunciation.
    Return JSON with:
    - accuracy score (0-100)
    - incorrect phonemes
    - stress issues
    - mispronounced syllables
    - simple Urdu suggestions (in Urdu Script) on how to improve lips/tongue position
    - recommended practice drill`;

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "audio/wav", // Assuming WAV from recorder
              data: audioBase64
            }
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: pronunciationSchema
      }
    });

    if (result.text) {
      return JSON.parse(result.text) as PronunciationResult;
    }
    throw new Error("Analysis failed");
  } catch (error) {
    console.error("Pronunciation Error:", error);
    // Fallback mock
    return {
      accuracyScore: 75,
      incorrectPhonemes: [],
      stressIssues: "None",
      mispronouncedSyllables: [],
      urduSuggestions: "بہت اچھا! تھوڑا اور زور دے کر بولیں۔ (ڈیمو)",
      practiceDrill: targetText
    };
  }
};