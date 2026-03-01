/**
 * BACKEND SETUP EXAMPLE FILE
 *
 * Purpose: Main server entry point for Civic Chai backend
 *
 * File: backend/src/index.ts
 *
 * Installation:
 * 1. mkdir civic-chai-backend && cd civic-chai-backend
 * 2. npm init -y
 * 3. npm install express cors dotenv axios
 * 4. npm install --save-dev typescript ts-node @types/express @types/node
 * 5. Create .env file with GEMINI_API_KEY and BACKEND_PORT
 * 6. Copy this file to src/index.ts
 * 7. npm run dev
 */

import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app: Express = express();
const PORT = process.env.BACKEND_PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

/**
 * MIDDLEWARE CONFIGURATION
 */

// Enable CORS for frontend communication
app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type']
  })
);

// Parse incoming JSON requests
app.use(express.json());

// Logging middleware
app.use((req: Request, res: Response, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

/**
 * ROUTES
 */

/**
 * Health Check Endpoint
 * GET /health
 *
 * Returns:
 * {
 *   "status": "ok",
 *   "service": "civic-chai-backend",
 *   "timestamp": "2024-01-15T10:30:00Z"
 * }
 */
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'civic-chai-backend',
    timestamp: new Date().toISOString()
  });
});

/**
 * Classification Endpoint
 * POST /api/classify
 *
 * This is the main endpoint for classifying civic concerns.
 * It receives a description and uses Gemini API to classify it.
 *
 * Request:
 * {
 *   "description": "There is a pothole on Main Street",
 *   "language": "en"
 * }
 *
 * Response:
 * {
 *   "category": "Roads",
 *   "confidence": 0.8
 * }
 */
app.post('/api/classify', async (req: Request, res: Response) => {
  try {
    const { description, language } = req.body;

    // Validation
    if (!description || typeof description !== 'string') {
      return res.status(400).json({
        error: 'Missing or invalid description',
        category: 'Other'
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      console.error('GEMINI_API_KEY not set in environment');
      return res.status(500).json({
        error: 'Server configuration error',
        category: 'Other'
      });
    }

    // Import axios dynamically to make it optional
    const axios = await import('axios');

    // Crafted prompt for Gemini to classify civic concerns
    const classifyPrompt = `You are a civic issue classifier. Classify this description into ONE category.

Categories available:
- Garbage: Waste, litter, dirt, rubbish
- Water: Water leaks, sewage, drainage, waterlog
- Roads: Potholes, cracks, damage, street condition
- Electricity: Power outages, broken lights, electrical issues
- Traffic: Traffic jams, signal problems, road congestion
- Other: Anything that doesn't fit above

Issue Language: ${language || 'en'}
Complaint: "${description.substring(0, 500)}"

IMPORTANT: Return ONLY valid JSON like this:
{"category":"Roads"}

Do NOT return markdown, code blocks, or explanations. Only JSON.`;

    // Call Gemini API
    const response = await axios.default.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [
          {
            parts: [{ text: classifyPrompt }]
          }
        ]
      },
      { timeout: 10000 } // 10 second timeout
    );

    // Extract text from response
    const geminiResponse = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!geminiResponse) {
      throw new Error('Empty response from Gemini');
    }

    // Parse JSON response
    let categoryData;
    try {
      categoryData = JSON.parse(geminiResponse);
    } catch (parseError) {
      console.error('Failed to parse Gemini response:', geminiResponse);
      return res.json({ category: 'Other' });
    }

    // Validate category
    const validCategories = ['Garbage', 'Water', 'Roads', 'Electricity', 'Traffic', 'Other'];
    const category = validCategories.includes(categoryData.category)
      ? categoryData.category
      : 'Other';

    res.json({
      category: category,
      confidence: 0.85 // Gemini is usually high confidence
    });

  } catch (error) {
    console.error('Classification error:', error instanceof Error ? error.message : error);

    // Return graceful fallback
    res.status(200).json({
      category: 'Other',
      error: 'Classification failed, defaulted to Other'
    });
  }
});

/**
 * Root endpoint
 */
app.get('/', (req: Request, res: Response) => {
  res.json({
    message: 'Civic Chai API Backend',
    version: '1.0.0',
    endpoints: {
      health: 'GET /health',
      classify: 'POST /api/classify'
    }
  });
});

/**
 * 404 Handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path
  });
});

/**
 * Error Handler
 */
app.use((err: Error, req: Request, res: Response, next: Function) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

/**
 * START SERVER
 */
const server = app.listen(PORT, () => {
  console.log(`\n${'='.repeat(50)}`);
  console.log(`✅ Civic Chai Backend Started`);
  console.log(`${'='.repeat(50)}`);
  console.log(`📍 Server: http://localhost:${PORT}`);
  console.log(`🔗 Frontend: ${FRONTEND_URL}`);
  console.log(`🚀 Health: http://localhost:${PORT}/health`);
  console.log(`🔑 API Key: ${process.env.GEMINI_API_KEY ? '✓ Set' : '✗ NOT SET'}`);
  console.log(`${'='.repeat(50)}\n`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

export default app;
