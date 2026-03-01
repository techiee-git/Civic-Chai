import { useState, useEffect } from 'react';
import { useSpeechRecognition } from '../../../hooks/useSpeechRecognition';

interface VoiceInputFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onVoiceInput: (transcript: string) => void;
  language: 'en' | 'hi' | 'mr';
  fieldName: string;
  listeningField: string | null;
  setListeningField: (field: string | null) => void;
  isTextarea?: boolean;
  showLabel?: boolean;
}

/**
 * Smart Voice Input Field Component
 * - Embedded microphone icon
 * - Speech-to-text transcription
 * - "Listening..." indicator when active
 * - Shows recorded text directly in field
 * - Supports both input and textarea
 */
export function VoiceInputField({
  label,
  placeholder,
  value,
  onChange,
  onVoiceInput,
  language,
  fieldName,
  listeningField,
  setListeningField,
  isTextarea = false,
  showLabel = true
}: VoiceInputFieldProps) {
  const { startListening, stopListening, transcript, error, isSupported } = useSpeechRecognition(language);
  const isListening = listeningField === fieldName;

  // Auto-update field when transcript changes
  useEffect(() => {
    if (isListening && transcript) {
      onVoiceInput(transcript);
    }
  }, [transcript, isListening]);

  const handleMicClick = () => {
    if (isListening) {
      // Stop listening
      stopListening();
      setListeningField(null);
    } else {
      // Start listening
      if (!isSupported) {
        alert('Voice input not supported in your browser');
        return;
      }
      setListeningField(fieldName);
      startListening();
    }
  };

  const commonInputClasses =
    'flex-1 px-4 py-3 rounded-lg bg-input-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all';

  if (isTextarea) {
    return (
      <div>
        {showLabel && label && (
          <label className="block text-sm font-medium mb-2 text-foreground">
            {label}
            <span className="text-destructive ml-1">*</span>
          </label>
        )}
        <div className="relative">
          <textarea
            name={fieldName}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            rows={5}
            className={`${commonInputClasses} resize-none w-full pr-12`}
          />

          {/* Microphone Button - Floating Right */}
          <button
            type="button"
            onClick={handleMicClick}
            className={`absolute right-3 bottom-3 p-2 rounded-lg transition-all ${
              isListening
                ? 'bg-red-500 text-white animate-pulse'
                : 'bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground'
            }`}
            title={isListening ? 'Stop recording' : 'Start recording'}
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
              <path d="M19 10v2a7 7 0 01-14 0v-2m14 0V9a9 9 0 00-18 0v1" />
            </svg>
          </button>

          {/* Listening Indicator */}
          {isListening && (
            <div className="absolute left-3 bottom-3 text-xs text-primary font-semibold flex items-center gap-1">
              🎤 Listening...
            </div>
          )}
        </div>
      </div>
    );
  }

  // Input field variant
  return (
    <div>
      {showLabel && label && (
        <label className="block text-sm font-medium mb-2 text-foreground">
          {label}
          <span className="text-destructive ml-1">*</span>
        </label>
      )}
      <div className="relative flex items-center">
        <input
          type="text"
          name={fieldName}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`${commonInputClasses} pr-12`}
        />

        {/* Microphone Button - Floating Right */}
        <button
          type="button"
          onClick={handleMicClick}
          className={`absolute right-3 p-2 rounded-lg transition-all ${
            isListening
              ? 'bg-red-500 text-white animate-pulse'
              : 'bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground'
          }`}
          title={isListening ? 'Stop recording' : 'Start recording'}
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
            <path d="M19 10v2a7 7 0 01-14 0v-2m14 0V9a9 9 0 00-18 0v1" />
          </svg>
        </button>

        {/* Listening Indicator */}
        {isListening && (
          <div className="absolute left-3 text-xs text-primary font-semibold">
            🎤
          </div>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <p className="text-xs text-destructive mt-1">Mic error: {error}</p>
      )}
    </div>
  );
}
