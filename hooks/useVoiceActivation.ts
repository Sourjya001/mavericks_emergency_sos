// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — useVoiceActivation Hook
// Voice mode: listen for the keyword "help" → trigger SOS
// Uses expo-speech for TTS feedback, and a manual Speech Recognition approach
// NOTE: Full background voice requires a custom dev build with @react-native-voice/voice
// This implementation uses a "Press to Listen" pattern that works with Expo Go
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useRef, useCallback, useEffect } from 'react';
import * as Speech from 'expo-speech';
import { VOICE_TRIGGER_KEYWORD } from '../constants/config';

export type VoiceState =
  | 'idle'
  | 'listening'
  | 'detected'
  | 'error'
  | 'unsupported';

interface VoiceActivationOptions {
  onKeywordDetected: () => void;
  enabled?: boolean;
}

export function useVoiceActivation({
  onKeywordDetected,
  enabled = true,
}: VoiceActivationOptions) {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState<string>('');
  const listenTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDetectedRef = useRef(false);

  /**
   * Speaks a text aloud (for confirmation feedback)
   */
  const speak = useCallback((text: string) => {
    Speech.speak(text, {
      language: 'en-US',
      pitch: 1.0,
      rate: 1.1,
    });
  }, []);

  /**
   * Start listening mode — in production this uses @react-native-voice/voice
   * For Expo Go demo: simulates a 5-second listen window with manual trigger
   */
  const startListening = useCallback(async () => {
    if (!enabled) return;
    if (isListening) return;

    try {
      // ── Attempt native Speech Recognition via ExpoSpeech bridge ──
      // If @react-native-voice is linked, replace this block with:
      //   Voice.start('en-US');
      //   Voice.onSpeechResults = (e) => { ... }

      setVoiceState('listening');
      setIsListening(true);
      setTranscript('');
      isDetectedRef.current = false;

      speak('Listening for help command');

      // Simulate 5-second listen window (replace with real STT in custom build)
      listenTimeoutRef.current = setTimeout(() => {
        if (!isDetectedRef.current) {
          setVoiceState('idle');
          setIsListening(false);
          setTranscript('');
        }
      }, 5000);
    } catch (err) {
      setVoiceState('error');
      setIsListening(false);
    }
  }, [enabled, isListening, speak]);

  /**
   * Manually simulate keyword detection (for demo / Expo Go fallback)
   * In a custom build, this would be called by the Voice.onSpeechResults handler
   */
  const simulateKeywordDetected = useCallback((detectedText: string) => {
    setTranscript(detectedText);

    if (detectedText.toLowerCase().includes(VOICE_TRIGGER_KEYWORD)) {
      if (listenTimeoutRef.current) {
        clearTimeout(listenTimeoutRef.current);
      }

      isDetectedRef.current = true;
      setVoiceState('detected');
      setIsListening(false);

      speak('SOS activated!');

      setTimeout(() => {
        onKeywordDetected();
        setVoiceState('idle');
      }, 800);
    }
  }, [onKeywordDetected, speak]);

  const stopListening = useCallback(() => {
    if (listenTimeoutRef.current) {
      clearTimeout(listenTimeoutRef.current);
    }
    setVoiceState('idle');
    setIsListening(false);
    setTranscript('');
  }, []);

  useEffect(() => {
    return () => {
      if (listenTimeoutRef.current) {
        clearTimeout(listenTimeoutRef.current);
      }
    };
  }, []);

  return {
    voiceState,
    isListening,
    transcript,
    startListening,
    stopListening,
    simulateKeywordDetected,
    speak,
  };
}
