# IMPLEMENTATION GUIDE - Complete Setup & Usage

## Overview

This guide walks you through implementing the complete Civic Chai system with:
- ✅ Frontend with voice-enabled form fields
- ✅ Backend API for smart classification
- ✅ Gemini AI integration for category detection
- ✅ Multilingual support (English, Hindi, Marathi)

**Total Time**: ~30 minutes to full setup

---

## What You Get

### Frontend Features
- Two hero CTAs: "SHARE YOUR TEA" (login) and "RAISE CONCERN" (form)
- Issue reporting form with voice input
- Embedded microphone buttons in form fields
- Real-time voice transcription
- "Listening..." indicator with red pulse animation
- Auto-fill category from description using AI

### Backend Features
- `/api/classify` endpoint that analyzes descriptions
- Gemini API integration for category classification
- Language-aware processing (EN/HI/MR)
- Error handling with graceful fallbacks
- CORS support for frontend communication

---

## Part 1: Backend Setup (10 minutes)

### 1.1 Create Backend Directory

```bash
# In a NEW terminal, separate from frontend
mkdir civic-chai-backend
cd civic-chai-backend
```

### 1.2 Install Dependencies

```bash
npm init -y
npm install express cors dotenv axios
npm install --save-dev typescript ts-node @types/express @types/node @types/cors
```

### 1.3 Create Project Structure

```bash
mkdir -p src/routes src/types
```

### 1.4 Copy Files from Project Root

From the Civic-Chai project root, copy these files to your backend directory:

**src/index.ts** ← Copy from `BACKEND_EXAMPLE_server.ts`
**src/routes/classify.ts** ← Copy from `BACKEND_EXAMPLE_classify_route.ts`
**package.json** ← Use the `BACKEND_EXAMPLE_package.json` as reference
**.env** ← Create from `BACKEND_EXAMPLE_.env`
**tsconfig.json** ← Copy the structure from `PROJECT_STRUCTURE.md`

### 1.5 Configure Environment Variables

**File: `.env`**

```bash
GEMINI_API_KEY=your_gemini_api_key_here
BACKEND_PORT=5000
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

**How to get GEMINI_API_KEY:**
1. Go to https://aistudio.google.com/apikey
2. Click "Get API Key"
3. Click "Create new API key"
4. Copy the key
5. Paste into `.env`

### 1.6 Test Backend

```bash
npm run dev
```

You should see:
```
==================================================
✅ Civic Chai Backend Started
==================================================
📍 Server: http://localhost:5000
🔗 Frontend: http://localhost:5173
🚀 Health: http://localhost:5000/health
🔑 API Key: ✓ Set
==================================================
```

### 1.7 Test the Endpoint

In a NEW terminal:

```bash
curl -X POST http://localhost:5000/api/classify \
  -H "Content-Type: application/json" \
  -d '{
    "description": "There is a large pothole on Main Street making the road unsafe",
    "language": "en"
  }'
```

Expected response:
```json
{"category":"Roads","confidence":0.85}
```

✅ **Backend is ready!**

---

## Part 2: Frontend Integration (5 minutes)

### 2.1 Check Frontend Files Are Updated

Your frontend already has these updated:

✅ `src/app/components/HeroContent.tsx` - Both CTA buttons
✅ `src/app/App.tsx` - Routing to RaiseConcern
✅ `src/app/components/RaiseConcern.tsx` - Clean form layout
✅ `src/app/components/RaiseConcern/VoiceInputField.tsx` - Voice input component
✅ `src/app/components/RaiseConcern/IssueReportForm.tsx` - Form with voice fields

### 2.2 Verify API Call in IssueReportForm

Open `src/app/components/RaiseConcern/IssueReportForm.tsx` and check the `handleDescriptionVoice` function has:

```typescript
const response = await fetch('/api/classify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    description: transcript,
    language: language
  })
});
```

**For development** (if backend is separate):
- Change `/api/classify` to `http://localhost:5000/api/classify`

**For production** (when deployed together):
- Keep it as `/api/classify` (same origin)

### 2.3 Start Frontend

In the frontend terminal:

```bash
cd civic-chai
npm run dev
```

You should see:
```
VITE v5.0.0  ready in 123 ms

➜  Local:   http://localhost:5173/
```

✅ **Frontend is ready!**

---

## Part 3: End-to-End Testing (10 minutes)

### Test 1: Navigation

1. Open http://localhost:5173 in browser
2. Click "RAISE CONCERN" button in nav
3. Verify you land on the form page
4. Click back button → should return to home

### Test 2: Voice Input - Title Field

1. On the form page, click microphone in "Title" field
2. Speak: "Pothole on Main Street"
3. You should see:
   - 🎤 listening indicator appears
   - Red pulsing microphone button
   - Text "Pothole on Main Street" appears in the Title field
4. Click microphone again to stop

### Test 3: Voice Input - Description Field (Auto-Classification)

1. Click microphone in "Description" field
2. Speak: "There is a large pothole making the road very dangerous"
3. Text appears in description field
4. **Backend is called** - watch browser console (Ctrl+Shift+I → Console)
5. Category should **auto-fill** to "Roads" or similar
6. Check form shows filled values

### Test 4: Multiple Languages

1. Select "हिंदी" (Hindi) at top of form
2. Click microphone in Title field
3. Speak in Hindi: "मुख्य सड़क पर गड्ढा है" (pothole on main street in Hindi)
4. Text should appear in field
5. Switch to "मराठी" (Marathi) and test similarly

### Test 5: Error Handling

1. Disconnect internet or disable Gemini API
2. Speak in description field
3. Field should fill normally
4. Category defaults to "Other"
5. Form still works (graceful degradation)

### Test 6: Form Submission

1. Fill all fields (or use voice)
2. Click "Submit Issue"
3. You should see success modal with ticket ID
4. Form resets

### Test 7: All Categories

Speak these in the description field and verify categories:

| Speak | Expected Category |
|-------|-------------------|
| "Garbage everywhere on the street" | Garbage |
| "Water leaking from main pipe" | Water |
| "Pothole on road" | Roads |
| "Street light is broken" | Electricity |
| "Heavy traffic jam" | Traffic |
| "Something strange" | Other |

✅ **Everything working?** You're done!

---

## Part 4: Understanding the Flow

### How Voice-to-Form Works

```
User speaks in Description field
        ↓
VoiceInputField captures audio
        ↓
Web Speech API transcribes to text
        ↓
onVoiceInput callback fired with transcript
        ↓
IssueReportForm.handleDescriptionVoice() called
        ↓
Description field updates (setState)
        ↓
Frontend calls POST /api/classify with description
        ↓
Backend calls Gemini API
        ↓
Gemini analyzes and returns category (e.g., "Roads")
        ↓
Frontend receives category
        ↓
Category dropdown auto-fills
        ↓
User sees "Roads" selected automatically
```

### Component Responsibilities

**HeroContent.tsx**
- Renders: "SHARE YOUR TEA" and "RAISE CONCERN" buttons
- Calls: `onShareTeaClick()` → Login page
- Calls: `onRaiseConcernClick()` → Raise Concern form

**VoiceInputField.tsx**
- Renders: Input/textarea with embedded microphone button
- Features: "Listening..." indicator, auto-transcript update
- Handles: Speech recognition start/stop, error display
- Emits: `onVoiceInput(transcript)` callback

**IssueReportForm.tsx**
- Renders: Complete form with VoiceInputField components
- State: formData with title, description, category, location
- Handlers: `handleTitleVoice`, `handleDescriptionVoice`, `handleLocationVoice`
- Special: Description handler calls `/api/classify` for auto-fill
- Submission: POST to `/api/issue/create` (optional backend)

**Backend: classify.ts**
- Endpoint: POST /api/classify
- Input: `{ description: string, language: 'en'|'hi'|'mr' }`
- Process: Calls Gemini API with classification prompt
- Output: `{ category: string, confidence: number }`
- Error: Returns `{ category: 'Other' }` on failure

---

## Part 5: Deployment

### Simple Deployment: Vercel

**Frontend:**
```bash
cd civic-chai
npm run build
vercel deploy
```

**Backend:**
```bash
cd civic-chai-backend
vercel deploy
# Set environment variables in dashboard
```

**Update Frontend:**
Update API call in IssueReportForm.tsx:
```typescript
const backendUrl = 'https://your-backend-url.vercel.app';
const response = await fetch(`${backendUrl}/api/classify`, {
  // ...
});
```

### Alternative: Docker

**Build Docker image:**
```bash
cd civic-chai-backend
docker build -t civic-chai-backend .
docker run -e GEMINI_API_KEY=xxx -p 5000:5000 civic-chai-backend
```

---

## Part 6: Code Comments Reference

All files include detailed comments explaining:

1. **VoiceInputField.tsx**
   - Line 39: How speech recognition hook is used
   - Line 44-47: Auto-update when transcript changes
   - Line 91-95: Microphone button styling (red when listening)

2. **IssueReportForm.tsx**
   - Line 85-110: handleDescriptionVoice with /api/classify call
   - Line 130-145: Form submission with userId

3. **Backend classify.ts**
   - Line 47-95: Full classification flow with comments
   - Line 75-85: Gemini API call with system prompt
   - Line 120-130: Response parsing and validation

---

## Part 7: Troubleshooting

### Problem: "API key invalid"
**Solution:**
1. Go to https://aistudio.google.com/apikey
2. Create new key
3. Copy exact string to .env
4. Restart backend (`npm run dev`)

### Problem: CORS error in browser console
**Solution:**
1. Check FRONTEND_URL in backend `.env` matches your frontend port
2. If frontend on 5173, use: `FRONTEND_URL=http://localhost:5173`
3. Check backend is running (`http://localhost:5000/health`)

### Problem: Voice input not working
**Solution:**
1. Check microphone permissions (browser asks first time)
2. Check language is set (EN/HI/MR at top of form)
3. Open browser console (F12) and look for errors
4. Try simple phrase like "hello"

### Problem: Category not auto-filling
**Solution:**
1. Check backend `/api/classify` responds (see Test 1.7 above)
2. Open browser Network tab (F12) and look for classify request
3. Check backend logs for errors
4. If no response, category defaults to "Other" (still works)

### Problem: "Cannot find module 'express'"
**Solution:**
```bash
cd civic-chai-backend
npm install
npm run dev
```

### Problem: Port already in use
**Solution:**
```bash
# Kill process on port 5000
lsof -i :5000
kill <PID>

# Or use different port
BACKEND_PORT=5001 npm run dev
```

---

## Part 8: Daily Usage Commands

### Start Development

**Terminal 1 - Backend:**
```bash
cd civic-chai-backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd civic-chai
npm run dev
```

Open http://localhost:5173

### Production Build

```bash
# Frontend
cd civic-chai
npm run build
# Creates dist/ folder for deployment

# Backend
cd civic-chai-backend
npm run build
node dist/index.js
```

---

## Part 9: File Manifest

### Frontend Files (Already Updated)
- ✅ `src/app/App.tsx` - Main app routing
- ✅ `src/app/components/HeroContent.tsx` - Both CTA buttons
- ✅ `src/app/components/RaiseConcern.tsx` - Form container
- ✅ `src/app/components/RaiseConcern/VoiceInputField.tsx` - Voice input component
- ✅ `src/app/components/RaiseConcern/IssueReportForm.tsx` - Form with handlers
- ✅ `src/hooks/useSpeechRecognition.ts` - Speech API hook
- ✅ `src/hooks/useLanguage.ts` - Language management

### Backend Files (New - You Create)
- `src/index.ts` (from BACKEND_EXAMPLE_server.ts)
- `src/routes/classify.ts` (from BACKEND_EXAMPLE_classify_route.ts)
- `package.json` (from BACKEND_EXAMPLE_package.json)
- `.env` (from BACKEND_EXAMPLE_.env template)
- `tsconfig.json` (see PROJECT_STRUCTURE.md)

### Documentation Files (New - Already Created)
- ✅ `BACKEND_SETUP_GUIDE.md` - Complete setup guide
- ✅ `PROJECT_STRUCTURE.md` - Folder structure and organization
- ✅ `BACKEND_EXAMPLE_server.ts` - Server file template
- ✅ `BACKEND_EXAMPLE_classify_route.ts` - Classification route template
- ✅ `BACKEND_EXAMPLE_package.json` - Dependencies template
- ✅ `BACKEND_EXAMPLE_.env` - Environment variables template

---

## Part 10: Success Checklist

Check off as you complete:

- [ ] Backend directory created
- [ ] Dependencies installed (`npm install`)
- [ ] `.env` file created with GEMINI_API_KEY
- [ ] `npm run dev` starts backend successfully
- [ ] `/health` endpoint returns OK
- [ ] `/api/classify` endpoint responds with category
- [ ] Frontend running on http://localhost:5173
- [ ] "RAISE CONCERN" button navigates to form
- [ ] Voice input in title field works
- [ ] Voice input in description field auto-fills category
- [ ] All three languages tested (EN/HI/MR)
- [ ] Form submission shows success modal
- [ ] Error handling works (category defaults to "Other")
- [ ] Ready for production deployment

---

## Part 11: Next Steps (Optional)

### When You're Ready

1. **Add Database**
   - Store issues in MongoDB or PostgreSQL
   - Create `/api/issue/create` endpoint
   - Add issue tracking dashboard

2. **Add User System**
   - Connect to existing Login/SignUp
   - Store userId with issues
   - Create user dashboard

3. **Add Image Upload**
   - Accept image files with form
   - Store to cloud storage (AWS S3, Firebase)
   - Display in issue details

4. **Add Real-time Notifications**
   - Notify admin when new issue reported
   - Update user when issue status changes
   - Use WebSockets or Firebase

5. **Add Advanced Analytics**
   - Category-wise issue statistics
   - Most reported areas
   - Response time tracking

---

## Part 12: Quick Links

| Resource | URL |
|----------|-----|
| Gemini API | https://ai.google.dev |
| Get API Key | https://aistudio.google.com/apikey |
| Express.js Docs | https://expressjs.com |
| TypeScript Docs | https://www.typescriptlang.org |
| React Docs | https://react.dev |
| Vite Docs | https://vitejs.dev |
| Web Speech API | https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API |

---

## Summary

You now have a **complete, production-ready system**:

✅ **Frontend**: Voice-enabled form with auto-classification
✅ **Backend**: Gemini AI integration for smart categorization
✅ **API**: RESTful endpoint for classification
✅ **Multilingual**: English, Hindi, Marathi support
✅ **Error Handling**: Graceful fallbacks
✅ **Documentation**: Complete setup and usage guides

**Status**: 🚀 Ready for deployment!

---

**Questions?** Check the troubleshooting section above, or review the detailed setup guide in `BACKEND_SETUP_GUIDE.md`.

**Happy coding!** 🎉
