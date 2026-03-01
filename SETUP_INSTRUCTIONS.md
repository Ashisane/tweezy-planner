# Tweezy Backend Setup Guide

## Step 1: Get API Keys (All FREE!)

### 1. Groq API Key (Primary LLM - Ultra Fast)
1. Go to: https://console.groq.com
2. Sign up/login
3. Click "API Keys" in sidebar
4. Click "Create API Key"
5. Copy key (starts with `gsk_...`)

### 2. OpenRouter API Key (Fallback)
1. Go to: https://openrouter.ai/keys
2. Sign up/login with Google
3. Click "Create Key"
4. Copy key (starts with `sk-or-...`)

### 3. Gemini API Key (Final Fallback + Paid Tier)
1. Go to: https://makersuite.google.com/app/apikey
2. Sign in with Google
3. Click "Create API Key"
4. Select "Create API key in new project"
5. Copy key (starts with `AIza...`)

### 4. Supabase Project
1. Go to: https://supabase.com
2. Sign up/login
3. Click "New Project"
4. Fill in:
   - **Name**: `tweezy-mvp`
   - **Database Password**: (save this!)
   - **Region**: Choose closest to you
5. Wait ~2 minutes for project to provision
6. Once ready, go to **Settings → API**
7. Copy:
   - **Project URL** (looks like `https://abc123.supabase.co`)
   - **Anon/Public Key** (starts with `eyJh...`)
   - **Service Role Key** (starts with `eyJh...`, different from anon key)

---

## Step 2: Apply Database Migration

1. In Supabase dashboard, go to **SQL Editor**
2. Click "New Query"
3. Open the file: `d:\Projects\Tweezy-mvp\supabase\migrations\001_initial_schema.sql`
4. Copy ALL contents
5. Paste into Supabase SQL Editor
6. Click "Run" (bottom right)
7. Verify success: Check **Table Editor** sidebar - you should see:
   - tasks
   - goals
   - habits
   - habit_logs
   - interaction_logs
   - user_profiles

---

## Step 3: Create Backend `.env` File

Create `d:\Projects\Tweezy-mvp\backend\.env` with:

```env
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key-here
SUPABASE_SERVICE_KEY=your-service-role-key-here

# LLMs (FREE APIs)
GROQ_API_KEY=gsk_...
OPENROUTER_API_KEY=sk-or-...
GEMINI_API_KEY=AIza...

# App
ENVIRONMENT=development
```

**Replace all values** with your actual keys from Step 1 and 4!

---

## Next Steps

Once you have:
- ✅ All 3 API keys (Groq, OpenRouter, Gemini)
- ✅ Supabase project created
- ✅ Migration applied successfully
- ✅ `.env` file created with real values

Let me know and we'll proceed to initialize the Poetry project and create the FastAPI backend!

---

## Troubleshooting

**Issue**: Supabase migration fails
- **Solution**: Make sure you're using the SQL Editor, not the Migration Manager
- Check for any error messages and share them

**Issue**: Can't get API keys
- **Solution**: All three services offer free tiers, no credit card required
- If stuck, let me know which service is blocking you
