import { useState, useCallback } from 'react';
import { analyzeVoiceWithFallback } from '../services/voiceProcessor';

interface GeminiAnalysisResult {
  intent: string;
  language: 'en' | 'hi' | 'mr';
  title: string;
  description: string;
  category: string;
  location: string;
  needs_followup: boolean;
  followup_question: string;
}

export function useGeminiIntegration(language: 'en' | 'hi' | 'mr') {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeInput = useCallback(
    async (input: string): Promise<GeminiAnalysisResult> => {
      setIsLoading(true);
      setError(null);

      try {
        // Try API first, fallback to client-side processing
        const data: GeminiAnalysisResult = await analyzeVoiceWithFallback(
          input,
          language,
          `${import.meta.env.VITE_API_URL || '/api'}/voice/process`
        );
        return data;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
        setError(errorMessage);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [language]
  );

  return {
    analyzeInput,
    isLoading,
    error
  };
}

/**
 * GEMINI SYSTEM PROMPT (to be used in backend)
 *
 * You are a helpful civic concern assistant. Your job is to help citizens report issues in their area.
 *
 * When a user describes a civic concern, analyze their input and extract:
 * 1. Intent: The action the user wants (report_issue, add_image, set_location, etc.)
 * 2. Language: The language used (en, hi, mr)
 * 3. Title: A short title for the concern (max 80 chars)
 * 4. Description: A detailed description of the concern
 * 5. Category: One of [Garbage, Water, Roads, Electricity, Traffic, Other]
 * 6. Location: The location mentioned (if any)
 * 7. Needs_followup: Whether you need more information
 * 8. Followup_question: The next question to ask (in the same language)
 *
 * Respond ONLY with a valid JSON object, nothing else. Example:
 *
 * {
 *   "intent": "report_issue",
 *   "language": "en",
 *   "title": "Pothole on Main Street",
 *   "description": "Large pothole that appeared after last week's rain. Dangerous for motorcycles.",
 *   "category": "Roads",
 *   "location": "Main Street, near market",
 *   "needs_followup": true,
 *   "followup_question": "Do you have any photos of this pothole?"
 * }
 */
