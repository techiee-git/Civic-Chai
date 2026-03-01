import { useEffect } from 'react';

interface Translations {
  [key: string]: string;
}

interface SuccessModalProps {
  isSuccess: boolean;
  ticketId: string;
  message: string;
  onClose: () => void;
  translations: Translations;
}

export function SuccessModal({
  isSuccess,
  ticketId,
  message,
  onClose,
  translations
}: SuccessModalProps) {
  useEffect(() => {
    // Auto-dismiss after 5 seconds
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  // Speak success message
  useEffect(() => {
    if (isSuccess && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  }, [isSuccess, message]);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in">
      <div className="bg-card rounded-xl p-8 max-w-md w-full shadow-2xl animate-in zoom-in scale-95">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          {isSuccess ? (
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center animate-in zoom-in delay-100">
              <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          ) : (
            <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
              <svg className="w-8 h-8 text-destructive" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          )}
        </div>

        {/* Message */}
        <h2 className="text-xl font-semibold text-center mb-2 text-foreground">
          {isSuccess
            ? (translations.successTitle || 'Submission Successful!')
            : (translations.errorTitle || 'Submission Failed')}
        </h2>

        <p className="text-center text-muted-foreground mb-6">{message}</p>

        {/* Ticket ID */}
        {isSuccess && ticketId && (
          <div className="bg-secondary/20 rounded-lg p-4 mb-6 text-center">
            <p className="text-xs text-muted-foreground mb-1">
              {translations.ticketId || 'Ticket ID'}
            </p>
            <p className="font-mono font-semibold text-foreground break-all">{ticketId}</p>
            <button
              onClick={() => {
                navigator.clipboard.writeText(ticketId);
                alert(translations.copiedClipboard || 'Copied to clipboard!');
              }}
              className="mt-2 text-xs text-primary hover:underline"
            >
              {translations.copy || 'Copy'}
            </button>
          </div>
        )}

        {/* Next Steps */}
        {isSuccess && (
          <div className="bg-secondary/10 rounded-lg p-4 mb-6">
            <p className="text-sm font-medium text-foreground mb-2">
              {translations.nextSteps || 'Next Steps:'}
            </p>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>✓ {translations.step1 || 'Your concern has been recorded'}</li>
              <li>✓ {translations.step2 || 'We will review and categorize it'}</li>
              <li>✓ {translations.step3 || 'You will receive updates on status'}</li>
            </ul>
          </div>
        )}

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full px-4 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:shadow-lg transition-all"
        >
          {translations.close || 'Close'}
        </button>
      </div>
    </div>
  );
}
