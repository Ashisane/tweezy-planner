import axios from 'axios';


// Use your computer's local IP address (same network as phone)
// Find your IP: run 'ipconfig' and look for IPv4 Address
const API_BASE_URL = 'http://192.168.1.6:8000';  // Your machine's IP address

export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 30000, // 30 second timeout
});

// Chat API
export const sendMessage = async (message: string, userId: string, context: any = {}) => {
    const response = await apiClient.post('/chat/', {
        message,
        user_id: userId,
        context,
    });
    return response.data;
};

// Voice transcription API (using Groq Whisper - free!)
export const transcribeAudio = async (audioUri: string) => {
    const formData = new FormData();
    formData.append('file', {
        uri: audioUri,
        type: 'audio/m4a',
        name: 'recording.m4a',
    } as any);

    const response = await apiClient.post('/transcribe/', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });

    return response.data.transcription;
};
