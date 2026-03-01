# Tweezy MVP

Tweezy MVP is an AI-powered habit and task management application.

## Project Structure
- `backend/` - The FastAPI backend, managing tasks, habits, and orchestrating AI components. Uses Python and Poetry.
- `mobile/` - The React Native/Expo mobile application.
- `supabase/` - Database migrations and configurations for Supabase.

## Getting Started

To get the project running locally, please refer to the detailed [SETUP_INSTRUCTIONS.md](./SETUP_INSTRUCTIONS.md) for step-by-step guidance on setting up:
- Database with Supabase
- AI API Keys (Groq, OpenRouter, Gemini)
- Backend environment variables

### Backend
1. Navigate to the `backend/` directory.
2. Install dependencies using Poetry: `poetry install`
3. Run the development server (typically `poetry run uvicorn app.main:app --reload` depending on your setup).

### Mobile App
1. Navigate to the `mobile/` directory.
2. Install dependencies: `npm install`
3. Start the Expo server: `npm start`
4. Use the Expo Go app on your phone or an emulator to preview the app.

## Contributing
This repository is prepared for GitHub. Remember to keep all `.env` files local and never commit your actual API keys or database passwords.
