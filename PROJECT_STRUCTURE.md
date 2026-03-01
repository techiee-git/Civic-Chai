# Complete Project Structure Guide

## Frontend Structure (Existing)

```
civic-chai/                          # Frontend project root
├── src/
│   ├── app/
│   │   ├── App.tsx                 # Main app component with routing
│   │   ├── components/
│   │   │   ├── Navigation.tsx       # Top navigation bar
│   │   │   ├── HeroContent.tsx      # Hero section with CTAs
│   │   │   ├── Login.tsx            # Login page
│   │   │   ├── SignUp.tsx           # Sign up page
│   │   │   ├── RaiseConcern.tsx     # Main raise concern page
│   │   │   └── RaiseConcern/        # RaiseConcern sub-components
│   │   │       ├── IssueReportForm.tsx      # Form with voice fields
│   │   │       ├── VoiceInputField.tsx      # Reusable voice input component
│   │   │       ├── SuccessModal.tsx         # Success confirmation modal
│   │   │       └── IssueReportForm.tsx      # Form state management
│   │   └── ... other components
│   ├── hooks/
│   │   ├── useSpeechRecognition.ts  # Voice recognition hook
│   │   ├── useLanguage.ts           # Language management hook
│   │   └── ... other hooks
│   ├── i18n/
│   │   └── translations.ts          # Language strings (EN/HI/MR)
│   └── assets/
│       └── ... images and static files
├── package.json
├── tsconfig.json
└── ... config files
```

---

## Backend Structure (NEW - You Create This)

```
civic-chai-backend/                 # NEW Backend project root
├── src/
│   ├── index.ts                    # Main server entry point
│   ├── routes/
│   │   ├── classify.ts             # POST /api/classify route
│   │   └── index.ts                # Export all routes
│   ├── controllers/                # Optional: Business logic
│   │   └── classifyController.ts   # Classification logic
│   ├── services/                   # Optional: External service calls
│   │   └── geminiService.ts        # Gemini API wrapper
│   ├── types/                      # TypeScript interfaces
│   │   └── index.ts                # Shared types
│   ├── middleware/                 # Optional: Express middleware
│   │   └── errorHandler.ts         # Error handling
│   └── utils/                      # Optional: Helper functions
│       └── logger.ts               # Logging utility
├── dist/                           # Compiled JavaScript (git ignored)
├── .env                            # Environment variables (git ignored)
├── .env.example                    # Template for .env
├── .gitignore                      # Git ignore rules
├── package.json                    # Dependencies
├── tsconfig.json                   # TypeScript config
├── README.md                       # Setup instructions
└── Dockerfile                      # Docker config (optional)
```

---

## Step-by-Step Setup

### 1. Create Backend Project

```bash
# In a new terminal/directory
mkdir civic-chai-backend
cd civic-chai-backend

# Initialize Node project
npm init -y

# Install dependencies
npm install express cors dotenv axios
npm install --save-dev typescript ts-node @types/express @types/node @types/cors

# Create source directory
mkdir -p src/routes src/types
```

### 2. Create TypeScript Config

**File: `civic-chai-backend/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### 3. Copy Example Files

Copy these files from the project root to your backend:

- `BACKEND_EXAMPLE_server.ts` → `civic-chai-backend/src/index.ts`
- `BACKEND_EXAMPLE_classify_route.ts` → `civic-chai-backend/src/routes/classify.ts`
- `BACKEND_EXAMPLE_package.json` → Update `civic-chai-backend/package.json`
- `BACKEND_EXAMPLE_.env` → `civic-chai-backend/.env`

### 4. Create .gitignore

**File: `civic-chai-backend/.gitignore`**

```
# Dependencies
node_modules/
npm-debug.log
yarn-debug.log
yarn-error.log

# Environment
.env
.env.local
.env.*.local

# Build
dist/
tsconfig.tsbuildinfo

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Logs
logs/
*.log
```

### 5. Update Frontend Fetch Calls

The frontend already has the correct fetch calls in `IssueReportForm.tsx`:

```typescript
// This code is already in your IssueReportForm.tsx
const response = await fetch('/api/classify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    description: transcript,
    language: language
  })
});
```

**IMPORTANT**: For development with two separate ports, update this to:

```typescript
// Development version (if backend on different port)
const response = await fetch('http://localhost:5000/api/classify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    description: transcript,
    language: language
  })
});

// Production version (same origin)
const response = await fetch('/api/classify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    description: transcript,
    language: language
  })
});
```

---

## Running Both Frontend and Backend

### Option 1: Two Terminal Tabs (Recommended for Development)

**Terminal 1: Frontend**
```bash
cd civic-chai
npm run dev
# Runs on http://localhost:5173
```

**Terminal 2: Backend**
```bash
cd civic-chai-backend
npm run dev
# Runs on http://localhost:5000
```

### Option 2: Background Process

```bash
# Start backend in background
cd civic-chai-backend
npm run dev &

# Start frontend
cd civic-chai
npm run dev
```

---

## Project Organization Best Practices

### Frontend (Already Good)
✅ Component organization by feature
✅ Separate hooks directory
✅ Centralized translations
✅ Asset management
✅ Clean TypeScript setup

### Backend (Recommendations)

**Minimal Setup** (Start Here):
```
src/
├── index.ts              # Server + routes
├── routes/
│   └── classify.ts       # Classification logic
└── .env
```

**Growing Project** (Add Later):
```
src/
├── index.ts              # Server initialization only
├── routes/
│   └── classify.ts       # Endpoint definitions
├── controllers/
│   └── classify.ts       # Business logic
├── services/
│   └── gemini.ts         # Gemini API wrapper
├── middleware/
│   └── errorHandler.ts   # Error handling
├── types/
│   └── index.ts          # TypeScript interfaces
└── config/
    └── env.ts            # Configuration
```

---

## Deployment Options

### Option 1: Vercel (Easiest)
```bash
npm install -g vercel
cd civic-chai-backend
vercel deploy
# Set environment variables in Vercel dashboard
```

### Option 2: Railway (Good for learning)
1. Push backend to GitHub
2. Go to railway.app
3. Connect GitHub repository
4. Set environment variables
5. Deploy

### Option 3: Docker
```bash
docker build -t civic-chai-backend .
docker run -e GEMINI_API_KEY=xxx -p 5000:5000 civic-chai-backend
```

### Option 4: AWS Lambda
- Convert to serverless using AWS SAM or Serverless Framework
- Deploy as function

---

## Integration Checklist

- [ ] Backend created and running on port 5000
- [ ] `.env` file configured with `GEMINI_API_KEY`
- [ ] GET `/health` returns `{"status":"ok",...}`
- [ ] POST `/api/classify` works with test data
- [ ] Frontend updated with backend URL
- [ ] Voice input in form triggers classification
- [ ] Category auto-fills after description
- [ ] All three languages (EN/HI/MR) work
- [ ] Error handling works (graceful fallback to "Other")

---

## Quick Reference URLs

**During Development**:
- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- Health Check: http://localhost:5000/health

**Environment Variables**:
- GEMINI_API_KEY: Get from https://aistudio.google.com/apikey
- BACKEND_PORT: 5000 (default)
- FRONTEND_URL: http://localhost:5173 (for CORS)

**Test Endpoints**:
```bash
# Health check
curl http://localhost:5000/health

# Classify concern
curl -X POST http://localhost:5000/api/classify \
  -H "Content-Type: application/json" \
  -d '{"description":"Pothole on Main Street","language":"en"}'
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Cannot find module 'express'" | Run `npm install` in backend directory |
| "GEMINI_API_KEY not found" | Check `.env` file exists with the key |
| CORS error | Verify FRONTEND_URL in `.env` matches your frontend port |
| Timeout on /api/classify | Check internet connection, Gemini API quota |
| "Empty response from Gemini" | Try with more descriptive complaint text |
| Port already in use | Kill process on port 5000: `lsof -i :5000` then `kill <PID>` |

---

## Next: Database (Optional Future Enhancement)

When you're ready to persist data:
```
- Add MongoDB or PostgreSQL
- Store issues in database
- Add issue tracking dashboard
- User dashboard with their submissions
```

For now, the form submits to `/api/issue/create` which you can implement similarly to `/api/classify`.

---

## Support Resources

- **Express.js**: https://expressjs.com
- **Gemini API**: https://ai.google.dev
- **TypeScript**: https://www.typescriptlang.org
- **CORS**: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS

---

**Status**: Ready to implement! 🚀

Follow the "Step-by-Step Setup" section to get your backend running.
