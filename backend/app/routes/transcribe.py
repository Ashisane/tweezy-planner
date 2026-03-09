from fastapi import APIRouter, UploadFile, File, HTTPException
from app.services.transcription_service import transcription_service
from app.utils.logger import logger

router = APIRouter()

@router.post("/")
async def transcribe_audio(file: UploadFile = File(...)):
    """
    Transcribe audio using Groq Whisper (FREE!)
    Accepts: audio files (m4a, mp3, wav, etc.)
    Returns: transcription text
    """
    try:
        # Read audio file
        contents = await file.read()
        
        # Transcribe using Groq Whisper
        transcription = await transcription_service.transcribe(contents, file.filename or "audio.m4a")
        
        logger.info(f"Transcription successful: {len(transcription)} characters")
        
        return {
            "transcription": transcription,
            "model": "groq/whisper-large-v3",
            "language": "en"
        }
    except Exception as e:
        logger.error(f"Transcription error: {e}")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")
