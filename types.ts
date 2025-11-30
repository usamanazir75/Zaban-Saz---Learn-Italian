export enum MessageRole {
  USER = 'user',
  MODEL = 'model'
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  text: string;
  timestamp: number;
}

export interface PronunciationResult {
  accuracyScore: number;
  incorrectPhonemes: string[];
  stressIssues: string;
  mispronouncedSyllables: string[];
  urduSuggestions: string;
  practiceDrill: string;
}

export interface LessonContent {
  id: string;
  type: 'vocabulary' | 'quiz' | 'speaking';
  question: string; // The prompt in Urdu
  targetText: string; // The Italian answer/word
  options?: string[]; // For quiz
  audioText?: string; // Text to speak via TTS
  explanation: string; // Urdu explanation
}

export interface LessonData {
  title: string;
  level: string;
  objectives: string;
  contents: LessonContent[];
}

export interface UserProgress {
  xp: number;
  streak: number;
  completedLessons: string[];
  hearts: number;
  level: 'A0' | 'A1' | 'A2' | 'B1' | 'B2';
}