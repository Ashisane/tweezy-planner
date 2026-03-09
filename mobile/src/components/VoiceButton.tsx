import React, { useState } from 'react';
import { TouchableOpacity, StyleSheet, View, Text } from 'react-native';
import {
    ExpoSpeechRecognitionModule,
    useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, spacing } from '../theme/colors';

interface VoiceButtonProps {
    onTranscription: (text: string) => void;
    onError?: (error: string) => void;
}

export const VoiceButton: React.FC<VoiceButtonProps> = ({ onTranscription, onError }) => {
    const [isRecording, setIsRecording] = useState(false);
    const [recognizing, setRecognizing] = useState(false);

    useSpeechRecognitionEvent('start', () => {
        setRecognizing(true);
    });

    useSpeechRecognitionEvent('end', () => {
        setRecognizing(false);
        setIsRecording(false);
    });

    useSpeechRecognitionEvent('result', (event) => {
        const transcript = event.results[0]?.transcript;
        if (transcript) {
            onTranscription(transcript);
        }
    });

    useSpeechRecognitionEvent('error', (event) => {
        console.error('Speech recognition error:', event.error);
        onError?.(event.error);
        setIsRecording(false);
        setRecognizing(false);
    });

    const handlePress = async () => {
        if (isRecording) {
            ExpoSpeechRecognitionModule.stop();
            setIsRecording(false);
        } else {
            try {
                const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
                if (!result.granted) {
                    onError?.('Microphone permission denied');
                    return;
                }

                await ExpoSpeechRecognitionModule.start({
                    lang: 'en-US',
                    interimResults: false,
                    maxAlternatives: 1,
                    continuous: false,
                });
                setIsRecording(true);
            } catch (error: any) {
                console.error('Failed to start speech recognition:', error);
                onError?.(error.message || 'Failed to start recording');
            }
        }
    };

    return (
        <View style={styles.container}>
            <TouchableOpacity
                style={[
                    styles.button,
                    isRecording && styles.recording,
                ]}
                onPress={handlePress}
                activeOpacity={0.7}
            >
                <MaterialIcons
                    name={isRecording ? 'stop' : 'mic'}
                    size={24}
                    color="#FFF"
                />
            </TouchableOpacity>
            {isRecording && (
                <Text style={styles.recordingText}>
                    {recognizing ? 'Listening...' : 'Processing...'}
                </Text>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
    },
    button: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#2D3436',
        justifyContent: 'center',
        alignItems: 'center',
    },
    recording: {
        backgroundColor: '#FF6B6B',
    },
    recordingText: {
        fontSize: 11,
        color: '#999',
        marginTop: 4,
    },
});
