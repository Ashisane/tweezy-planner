import tempfile
import os
from groq import Groq
from app.config import settings
from app.utils.logger import logger

# Configure Groq client
groq_client = Groq(api_key=settings.groq_api_key)

class TranscriptionService:
    async def transcribe(self, audio_data: bytes, filename: str) -> str:
        """
        Transcribe audio using Groq Whisper API (FREE!)
        
        Args:
            audio_data: Audio file bytes
            filename: Original filename (for extension)
            
        Returns:
            Transcription text
        """
        logger.info(f"🎤 Transcribing audio with Groq Whisper: {filename}")
        
        # Save to temporary file (Groq requires file path)
        with tempfile.NamedTemporaryFile(delete=False, suffix=os.path.splitext(filename)[1]) as temp_file:
            temp_file.write(audio_data)
            temp_file_path = temp_file.name
        
        try:
            # Transcribe using Groq Whisper (whisper-large-v3)
            with open(temp_file_path, 'rb') as audio_file:
                transcription = groq_client.audio.transcriptions.create(
                    model="whisper-large-v3",
                    file=audio_file,
                    response_format="text",
                    language="en",  # Can be auto-detected or specified
                )
            
            logger.info(f"✅ Groq Whisper transcription successful")
            return transcription.strip()
            
        finally:
            # Clean up temp file
            if os.path.exists(temp_file_path):
                os.unlink(temp_file_path)

transcription_service = TranscriptionService()
