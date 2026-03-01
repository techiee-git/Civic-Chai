# Backend Setup Guide - Civic Chai Raise Concerns API

## Overview

This guide shows you how to implement the `/api/classify` endpoint that powers the smart form auto-fill feature. When users speak their concern, the description is sent to this endpoint, which uses Gemini API to extract the issue category.

---

## 1. Prerequisites

You need:
- Node.js (v16+) and npm
- Google Cloud Project with Gemini API enabled
- Express.js (or similar backend framework)
- CORS middleware for frontend communication

---

## 2. Installation

### Step 1: Create Backend Directory

```bash
mkdir civic-chai-backend
cd civic-chai-backend
npm init -y
```

### Step 2: Install Dependencies

```bash
npm install express cors dotenv axios
npm install --save-dev nodemon ts-node typescript @types/express @types/node
```

### Step 3: Setup Gemini API

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable "Google Generative AI API"
4. Create API key:
   - Navigation Menu → APIs & Services → Credentials
   - Click "Create Credentials" → "API Key"
   - Copy the key

### Step 4: Create .env File

```bash
# .env
GEMINI_API_KEY=your_api_key_here
BACKEND_PORT=5000
FRONTEND_URL=http://localhost:5173
```

---

## 3. Implementation

### Option A: Using Gemini REST API (Recommended for Quick Setup)

**File: `src/routes/classify.ts`**

```typescript
import express, { Request, Response } from 'express';
import axios from 'axios';

const router = express.Router();

interface ClassifyRequest {
  description: string;
  language: 'en' | 'hi' | 'mr';
}

interface ClassifyResponse {
  category: string;
  confidence?: number;
  error?: string;
}

/**
 * POST /api/classify
 *
 * Classifies a civic concern description into a category using Gemini API
 *
 * Request Body:
 * {
 *   "description": "There is a pothole on Main Street",
 *   "language": "en"
 * }
 *
 * Response:
 * {
 *   "category": "Roads"
 * }
 *
 * Categories: Garbage | Water | Roads | Electricity | Traffic | Other
 */
router.post('/classify', async (req: Request, res: Response) => {
  try {
    const { description, language } = req.body as ClassifyRequest;

    // Validate input
    if (!description || description.trim().length === 0) {
      return res.status(400).json({
        category: 'Other',
        error: 'Empty description'
      });
    }

    // Call Gemini API
    const classifyPrompt = `You are an AI civic issue classifier. Analyze the following civic complaint and classify it into ONE category only.

Language: ${language}
Complaint: "${description}"

Return ONLY a JSON object with this exact format:
{"category": "Garbage" | "Water" | "Roads" | "Electricity" | "Traffic" | "Other"}

Do not explain. Return JSON only. No markdown, no code blocks, just raw JSON.`;

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [
          {
            parts: [
              {
                text: classifyPrompt
              }
            ]
          }
        ]
      }
    );

    // Extract category from Gemini response
    const geminiText = response.data.candidates[0].content.parts[0].text;

    // Parse JSON response
    let categoryData = JSON.parse(geminiText);

    // Validate category
    const validCategories = ['Garbage', 'Water', 'Roads', 'Electricity', 'Traffic', 'Other'];
    const category = validCategories.includes(categoryData.category)
      ? categoryData.category
      : 'Other';

    res.json({
      category: category,
      confidence: 0.8 // Optional: can be calculated based on keyword matching
    });

  } catch (error) {
    console.error('Classification error:', error);
    res.status(500).json({
      category: 'Other',
      error: 'Failed to classify'
    });
  }
});

export default router;
```

---

### Option B: Direct Gemini SDK Integration

**File: `src/routes/classify-sdk.ts`**

```typescript
import express, { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';

const router = express.Router();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

interface ClassifyRequest {
  description: string;
  language: 'en' | 'hi' | 'mr';
}

/**
 * Using Google Generative AI SDK
 * Install: npm install @google/generative-ai
 */
router.post('/classify', async (req: Request, res: Response) => {
  try {
    const { description, language } = req.body as ClassifyRequest;

    if (!description || description.trim().length === 0) {
      return res.json({ category: 'Other' });
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `Classify this civic concern into ONE category: Garbage | Water | Roads | Electricity | Traffic | Other

Language: ${language}
Concern: "${description}"

Return ONLY JSON: {"category": "..."}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    const categoryData = JSON.parse(text);
    const validCategories = ['Garbage', 'Water', 'Roads', 'Electricity', 'Traffic', 'Other'];

    const category = validCategories.includes(categoryData.category)
      ? categoryData.category
      : 'Other';

    res.json({ category });

  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({
      category: 'Other',
      error: 'Classification failed'
    });
  }
});

export default router;
```

---

### Main Server File

**File: `src/index.ts`**

```typescript
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import classifyRouter from './routes/classify';

dotenv.config();

const app = express();
const PORT = process.env.BACKEND_PORT || 5000;

/**
 * Middleware
 */
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());

/**
 * Routes
 */
app.use('/api', classifyRouter);

/**
 * Health Check
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'civic-chai-backend' });
});

/**
 * Start Server
 */
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🔗 Frontend configured for: ${process.env.FRONTEND_URL}`);
});
```

---

## 4. Frontend Integration

### Frontend API Call Example

**File: `src/app/components/RaiseConcern/IssueReportForm.tsx` (snippet)**

```typescript
/**
 * Called when user completes voice input in the Description field
 *
 * Flow:
 * 1. User speaks: "Pothole on Main Street"
 * 2. VoiceInputField converts to text
 * 3. This handler fills the description field
 * 4. Automatically calls backend to classify
 * 5. Backend returns category (e.g., "Roads")
 * 6. Category dropdown auto-fills
 */
const handleDescriptionVoice = async (transcript: string) => {
  // Step 1: Update description field immediately
  const updated = { ...formData, description: transcript };
  setFormData(updated);
  onChange(updated);

  // Step 2: Send to backend for classification
  try {
    const response = await fetch('/api/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        description: transcript,
        language: language
      })
    });

    if (response.ok) {
      const result = await response.json();

      // Step 3: If category detected, auto-fill it
      if (result.category) {
        const updatedWithCategory = {
          ...updated,
          category: result.category
        };
        setFormData(updatedWithCategory);
        onChange(updatedWithCategory);

        // Optional: Show toast notification
        console.log(`✅ Category auto-filled: ${result.category}`);
      }
    }
  } catch (error) {
    console.error('Classification failed:', error);
    // Form still filled with description, just no auto category
  }
};
```

---

## 5. Deployment

### Development Testing

```bash
# Terminal 1: Backend
cd civic-chai-backend
npm run dev

# Terminal 2: Frontend
cd civic-chai
npm run dev

# Test at http://localhost:5173
```

### Production Deployment

#### Vercel (Recommended for Quick Deploy)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel depl

# Set environment variables in Vercel dashboard
# GEMINI_API_KEY=your_key
# FRONTEND_URL=your_frontend_url
```

#### Docker (For Self-Hosting)

**File: `Dockerfile`**

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

RUN npm run build

EXPOSE 5000

CMD ["node", "dist/index.js"]
```

**File: `.dockerignore`**

```
node_modules
.env
dist
.git
```

**Deploy:**

```bash
docker build -t civic-chai-backend .
docker run -e GEMINI_API_KEY=xxx -p 5000:5000 civic-chai-backend
```

---

## 6. Testing

### Manual Test with cURL

```bash
curl -X POST http://localhost:5000/api/classify \
  -H "Content-Type: application/json" \
  -d '{
    "description": "There is a pothole on Main Street making driving difficult",
    "language": "en"
  }'

# Expected Response:
# {
#   "category": "Roads",
#   "confidence": 0.8
# }
```

### Test All Categories

```bash
# Garbage
curl -X POST http://localhost:5000/api/classify \
  -H "Content-Type: application/json" \
  -d '{"description": "Trash scattered everywhere on the street", "language": "en"}'

# Water
curl -X POST http://localhost:5000/api/classify \
  -H "Content-Type: application/json" \
  -d '{"description": "Water leaking from main pipe", "language": "en"}'

# Electricity
curl -X POST http://localhost:5000/api/classify \
  -H "Content-Type: application/json" \
  -d '{"description": "Street light is broken and dark", "language": "en"}'

# Traffic
curl -X POST http://localhost:5000/api/classify \
  -H "Content-Type: application/json" \
  -d '{"description": "Heavy traffic jam, signal not working", "language": "en"}'
```

---

## 7. Troubleshooting

### Issue: "API key invalid"
- Check your `.env` file has correct key
- Verify API is enabled in Google Cloud Console
- Ensure GEMINI_API_KEY is set before starting server

### Issue: "CORS error"
- Verify FRONTEND_URL is correct in `.env`
- Check frontend is running on correct port (5173)
- Make sure cors middleware is before routes

### Issue: "Category returned as 'Other'"
- Gemini API may not understand the description
- Try with more specific keywords (e.g., "pothole" for Roads)
- Check language parameter matches

### Issue: "Empty/null response"
- Check Gemini API response format
- Verify JSON parsing is working
- Add console.logs in backend for debugging

---

## 8. Environment Variables Reference

```bash
# Required
GEMINI_API_KEY=your_gemini_api_key

# Optional with Defaults
BACKEND_PORT=5000
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

---

## 9. File Structure

```
civic-chai-backend/
├── src/
│   ├── routes/
│   │   └── classify.ts          # Main classification endpoint
│   ├── index.ts                 # Server entry point
│   └── types/                   # TypeScript types
├── .env                         # Environment variables
├── .env.example                 # Template for .env
├── package.json
├── tsconfig.json
└── README.md
```

---

## 10. Next Steps

1. ✅ Set up backend locally
2. ✅ Test `/api/classify` endpoint with cURL
3. ✅ Run frontend and test voice classification
4. ✅ Deploy to production (Vercel or Docker)
5. ✅ Monitor API usage and errors

---

## Support

For issues with:
- **Gemini API**: Check [Google AI Studio](https://aistudio.google.com/)
- **Backend Setup**: Verify Node.js and npm versions
- **Frontend Integration**: Check browser console for fetch errors

**Quick Test Command:**
```bash
# Check if backend is running
curl http://localhost:5000/health
```

Expected output:
```json
{"status":"ok","service":"civic-chai-backend"}
```

---

**Status**: Ready for implementation! 🚀
