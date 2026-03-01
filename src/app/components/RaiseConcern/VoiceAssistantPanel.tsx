import { useState, useRef, useEffect } from 'react';
import { FormData } from '../RaiseConcern';
import { useSpeechRecognition } from '../../../hooks/useSpeechRecognition';
import { useGeminiIntegration } from '../../../hooks/useGeminiIntegration';

interface Translations {
  [key: string]: string;
}

interface VoiceAssistantPanelProps {
  onFormUpdate: (data: Partial<FormData>) => void;
  language: 'en' | 'hi' | 'mr';
  translations: Translations;
  formRef: React.RefObject<HTMLDivElement>;
}

interface Message {
  type: 'user' | 'system' | 'action';
  text: string;
  timestamp: Date;
  data?: any;
}

/**
 * Fixed-height chat panel with internal scroll.
 * Shows ONLY structured, action-oriented responses.
 * NO long conversational text.
 */
export function VoiceAssistantPanel({
  onFormUpdate,
  language,
  translations,
  formRef
}: VoiceAssistantPanelProps) {
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { startListening, stopListening, transcript, error, isSupported } = useSpeechRecognition(language);
  const { analyzeInput } = useGeminiIntegration(language);

  // Auto-scroll messages to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleVoiceStart = async () => {
    if (!isSupported) {
      alert(translations.voiceNotSupported || 'Voice input not supported');
      return;
    }

    setIsListening(true);
    setMessages((prev) => [...prev, {
      type: 'system',
      text: '🎤 Listening...',
      timestamp: new Date()
    }]);

    startListening();
  };

  const handleVoiceStop = async () => {
    setIsListening(false);
    stopListening();

    if (!transcript) return;

    // Add user's voice input
    setMessages((prev) => [...prev, {
      type: 'user',
      text: transcript,
      timestamp: new Date()
    }]);

    setIsProcessing(true);

    try {
      const result = await analyzeInput(transcript);

      // Show ONLY what was detected (structured, not conversational)
      const detectedFields = [];
      if (result.title) detectedFields.push(`Title: ${result.title}`);
      if (result.category) detectedFields.push(`Category: ${result.category}`);
      if (result.location) detectedFields.push(`Location: ${result.location}`);
      if (result.description) detectedFields.push(`Description: ${result.description.substring(0, 50)}...`);

      // Action message
      const actionText = detectedFields.length > 0
        ? `✅ Detected:\n${detectedFields.join('\n')}`
        : '⚠️ Could not extract information. Please try again.';

      setMessages((prev) => [...prev, {
        type: 'action',
        text: actionText,
        timestamp: new Date(),
        data: result
      }]);

      // Auto-fill form fields
      if (result.title) onFormUpdate({ title: result.title });
      if (result.description) onFormUpdate({ description: result.description });
      if (result.category) onFormUpdate({ category: result.category });
      if (result.location) onFormUpdate({ location: result.location });

    } catch (err) {
      console.error('Error:', err);
      setMessages((prev) => [...prev, {
        type: 'system',
        text: '❌ Error processing input',
        timestamp: new Date()
      }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleManualSubmit = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' || !e.currentTarget.value) return;

    const text = e.currentTarget.value;
    e.currentTarget.value = '';

    // Add user input
    setMessages((prev) => [...prev, {
      type: 'user',
      text,
      timestamp: new Date()
    }]);

    setIsProcessing(true);

    try {
      const result = await analyzeInput(text);

      const detectedFields = [];
      if (result.title) detectedFields.push(`Title: ${result.title}`);
      if (result.category) detectedFields.push(`Category: ${result.category}`);
      if (result.location) detectedFields.push(`Location: ${result.location}`);

      const actionText = detectedFields.length > 0
        ? `✅ Detected:\n${detectedFields.join('\n')}`
        : '⚠️ No information extracted';

      setMessages((prev) => [...prev, {
        type: 'action',
        text: actionText,
        timestamp: new Date(),
        data: result
      }]);

      if (result.title) onFormUpdate({ title: result.title });
      if (result.description) onFormUpdate({ description: result.description });
      if (result.category) onFormUpdate({ category: result.category });
      if (result.location) onFormUpdate({ location: result.location });

    } catch (err) {
      setMessages((prev) => [...prev, {
        type: 'system',
        text: '❌ Error',
        timestamp: new Date()
      }]);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col h-full rounded-xl border border-border bg-card shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-3 bg-secondary/10 border-b border-border flex-shrink-0">
        <h3 className="text-sm font-semibold text-foreground">AI Assistant</h3>
        <p className="text-xs text-muted-foreground mt-0.5">Voice or text commands</p>
      </div>

      {/* Messages - FIXED HEIGHT, INTERNAL SCROLL ONLY */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
        {messages.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground text-xs">
            <p>Speak or type commands</p>
            <p className="text-xs text-muted-foreground/50 mt-2">
              "Report pothole on Main Street"
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`text-xs px-2 py-1 rounded max-w-xs break-words whitespace-pre-wrap ${
                  msg.type === 'user'
                    ? 'bg-primary text-primary-foreground rounded-br-none'
                    : msg.type === 'action'
                      ? 'bg-green-100/30 text-foreground border border-green-200'
                      : 'bg-secondary text-secondary-foreground'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Controls - FIXED, NO EXPANSION */}
      <div className="p-3 border-t border-border space-y-2 flex-shrink-0">
        {/* Voice Button */}
        <button
          onClick={isListening ? handleVoiceStop : handleVoiceStart}
          disabled={isProcessing}
          className={`w-full py-2 rounded text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
            isListening
              ? 'bg-red-500 text-white animate-pulse'
              : 'bg-primary text-primary-foreground hover:shadow-md'
          } disabled:opacity-50`}
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
            <path d="M19 10v2a7 7 0 01-14 0v-2" />
          </svg>
          {isListening ? 'Stop' : 'Voice'}
        </button>

        {/* Text Input */}
        <input
          type="text"
          placeholder="Or type..."
          onKeyPress={handleManualSubmit}
          disabled={isProcessing}
          className="w-full px-2 py-1.5 text-xs rounded bg-input-background border border-border focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
        />

        {/* Error */}
        {error && (
          <div className="text-xs text-destructive bg-destructive/10 p-1 rounded">
            Mic error: {error}
          </div>
        )}
      </div>
    </div>
  );
}
