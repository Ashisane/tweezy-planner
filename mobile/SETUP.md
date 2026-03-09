# Week 2 Mobile App Setup Instructions

## Prerequisites
1. Install Expo Go app on your phone:
   - iOS: [App Store](https://apps.apple.com/app/expo-go/id982107779)
   - Android: [Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)

## Update Configuration Files

### 1. Update Supabase Config
Edit `mobile/src/lib/supabase.ts`:
```typescript
const supabaseUrl = 'YOUR_SUPABASE_URL';  // From Week 1
const supabaseAnonKey = 'YOUR_ANON_KEY';  // From Week 1
```

### 2. Update API URL (if needed)
Edit `mobile/src/lib/apiClient.ts`:
```typescript
// For testing on your phone, use your computer's local IP
const API_BASE_URL = 'http://YOUR_IP:8000';  // e.g., http://192.168.1.100:8000
// Find your IP: run `ipconfig` on Windows, look for IPv4 Address
```

## Running the App

### 1. Start Backend (if not running)
```powershell
cd d:\Projects\Tweezy-mvp\backend
poetry run python -m app.main
```

### 2. Start Mobile App
```powershell
cd d:\Projects\Tweezy-mvp\mobile
npx expo start
```

### 3. Open on Your Phone
1. Scan the QR code with:
   - iOS: Camera app
   - Android: Expo Go app
2. App should load in Expo Go

## Testing Voice + Chat

1. **Test Voice Recording**:
   - Tap microphone button
   - Say: "I want to build abs this month"
   - Button turns red while recording
   - Tap again to stop

2. **Test Text Input**:
   - Type a goal in the text box
   - Tap "Send"

3. **See AI Response**:
   - Monthly goal, weekly goals, and daily tasks will appear
   - Tasks show day, time, and duration

## Troubleshooting

**Issue**: Cannot connect to backend
- Solution: Make sure backend is running and use your local IP (not localhost) in `apiClient.ts`

**Issue**: Microphone permission denied
- Solution: Allow microphone access when prompted by the app

**Issue**: Transcription fails
- Solution: Make sure Groq API key is set in backend `.env`

---

**Current Features**:
- ✅ Voice recording with pulse animation
- ✅ Voice transcription (Groq Whisper - free!)
- ✅ Text input
- ✅ AI task decomposition
- ✅ Custom design (#C9D8B6 colors)
- ⏳ Auth screens (Week 2 Part 2)
- ⏳ Task management screens (Week 3)
