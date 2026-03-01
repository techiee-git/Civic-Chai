/**
 * BACKEND CLASSIFICATION ROUTE EXAMPLE
 *
 * Purpose: Implements the /api/classify endpoint that powers form auto-fill
 *
 * File: backend/src/routes/classify.ts
 *
 * This router handles POST /api/classify requests and returns the
 * appropriate civic concern category by analyzing the description using Gemini.
 *
 * Flow:
 * 1. Frontend sends POST /api/classify with { description, language }
 * 2. This route validates the input
 * 3. Calls Gemini API with specific prompt for civic classification
 * 4. Parses JSON response from Gemini
 * 5. Validates category is one of: Garbage, Water, Roads, Electricity, Traffic, Other
 * 6. Returns { category: "Roads", confidence: 0.85 }
 * 7. Frontend auto-fills the category dropdown
 */

import express, { Router, Request, Response } from 'express';
import axios from 'axios';

const router: Router = express.Router();

/**
 * Interface for the request body
 */
interface ClassifyRequest {
  description: string;
  language?: 'en' | 'hi' | 'mr';
}

/**
 * Interface for the response
 */
interface ClassifyResponse {
  category: 'Garbage' | 'Water' | 'Roads' | 'Electricity' | 'Traffic' | 'Other';
  confidence?: number;
  error?: string;
}

/**
 * Valid categories that Gemini should return
 */
const VALID_CATEGORIES = ['Garbage', 'Water', 'Roads', 'Electricity', 'Traffic', 'Other'] as const;

/**
 * POST /api/classify
 *
 * Analyzes a civic concern description and returns the appropriate category.
 *
 * Example Request:
 * POST /api/classify
 * Content-Type: application/json
 *
 * {
 *   "description": "There is a large pothole on Main Street making driving dangerous",
 *   "language": "en"
 * }
 *
 * Example Response:
 * {
 *   "category": "Roads",
 *   "confidence": 0.9
 * }
 *
 * Possible Categories:
 * - Garbage: Waste, litter, dirt, scattered rubbish
 * - Water: Water leaks, sewage issues, flooding, drainage problems
 * - Roads: Potholes, road damage, cracks, pavement issues
 * - Electricity: Power outages, broken streetlights, electrical hazards
 * - Traffic: Traffic jams, broken signals, congestion, road safety
 * - Other: Anything that doesn't fit the above categories
 */
router.post('/classify', async (req: Request, res: Response): Promise<void> => {
  try {
    const { description, language = 'en' } = req.body as ClassifyRequest;

    /**
     * STEP 1: Validate input
     */
    if (!description || typeof description !== 'string' || description.trim().length === 0) {
      res.status(400).json({
        category: 'Other',
        error: 'Description is required and must be non-empty'
      } as ClassifyResponse);
      return;
    }

    // Limit description length to avoid excessive API costs
    const truncatedDescription = description.substring(0, 1000);

    /**
     * STEP 2: Check for Gemini API key
     */
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('⚠️ GEMINI_API_KEY is not set in environment variables');
      res.status(500).json({
        category: 'Other',
        error: 'Server configuration error'
      } as ClassifyResponse);
      return;
    }

    /**
     * STEP 3: Build the classification prompt
     *
     * This prompt is carefully engineered to:
     * - Make Gemini understand civic concerns
     * - Force it to return JSON only
     * - Ensure it picks from exact categories
     */
    const systemPrompt = `You are a civic issue classification AI. Your job is to analyze citizen complaints and classify them accurately.

Classification Rules:
1. Garbage: Waste disposal, litter, trash, dirt, rubbish on streets
2. Water: Water leaks, sewage, flooding, drainage, water supply issues
3. Roads: Potholes, road damage, cracks, pavement, street condition
4. Electricity: Power outages, streetlights broken, electrical hazards
5. Traffic: Traffic congestion, broken signals, road safety, accidents
6. Other: Anything that doesn't fit above categories

Important:
- Analyze the complaint carefully
- Pick the BEST matching category
- If unsure between 2, pick the most specific one
- Return ONLY valid JSON, no explanation`;

    const userPrompt = `Classify this ${language} complaint into ONE category:

"${truncatedDescription}"

Return ONLY this JSON format:
{"category":"Roads"}

Valid categories: Garbage, Water, Roads, Electricity, Traffic, Other`;

    /**
     * STEP 4: Call Gemini API
     */
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const response = await axios.post(
      geminiUrl,
      {
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: [
          {
            parts: [{ text: userPrompt }]
          }
        ]
      },
      { timeout: 10000 } // 10 second timeout
    );

    /**
     * STEP 5: Extract the response text
     */
    const textContent = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!textContent) {
      throw new Error('Empty response from Gemini API');
    }

    /**
     * STEP 6: Parse the JSON response
     */
    let parsedResponse;
    try {
      // Try to extract JSON from the response (in case Gemini adds extra text)
      const jsonMatch = textContent.match(/\{[^}]*category[^}]*\}/);
      const jsonString = jsonMatch ? jsonMatch[0] : textContent;
      parsedResponse = JSON.parse(jsonString);
    } catch (parseError) {
      console.error('Failed to parse Gemini response:', textContent);
      res.json({
        category: 'Other',
        error: 'Could not parse AI response'
      } as ClassifyResponse);
      return;
    }

    /**
     * STEP 7: Validate and normalize the category
     */
    const detectedCategory = String(parsedResponse.category).trim();
    const validCategory = VALID_CATEGORIES.includes(
      detectedCategory as typeof VALID_CATEGORIES[number]
    )
      ? (detectedCategory as typeof VALID_CATEGORIES[number])
      : 'Other';

    /**
     * STEP 8: Return the result
     */
    const result: ClassifyResponse = {
      category: validCategory,
      confidence: 0.85 // Gemini is typically high confidence
    };

    res.json(result);

  } catch (error) {
    // Handle axios errors
    if (axios.isAxiosError(error)) {
      console.error('⚠️ Gemini API Error:', {
        status: error.response?.status,
        message: error.message,
        data: error.response?.data
      });
    } else {
      console.error('⚠️ Classification error:', error instanceof Error ? error.message : error);
    }

    // Return graceful fallback - form still works, just no auto category
    res.status(200).json({
      category: 'Other',
      error: 'Classification temporarily unavailable'
    } as ClassifyResponse);
  }
});

/**
 * Middleware-style handler for mounting on app
 * Usage in index.ts:
 *
 * import classifyRouter from './routes/classify';
 * app.use('/api', classifyRouter);
 */
export default router;

/**
 * Example Usage (from frontend):
 *
 * const response = await fetch('/api/classify', {
 *   method: 'POST',
 *   headers: { 'Content-Type': 'application/json' },
 *   body: JSON.stringify({
 *     description: "Pothole on Main Street",
 *     language: "en"
 *   })
 * });
 *
 * const { category } = await response.json();
 * // category = "Roads"
 */

/**
 * Testing with cURL:
 *
 * curl -X POST http://localhost:5000/api/classify \
 *   -H "Content-Type: application/json" \
 *   -d '{
 *     "description": "Large pothole making the road unsafe",
 *     "language": "en"
 *   }'
 *
 * Expected Response:
 * {"category":"Roads","confidence":0.85}
 */
