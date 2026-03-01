import { useState, useRef } from 'react';
import { IssueReportForm } from './RaiseConcern/IssueReportForm';
import { SuccessModal } from './RaiseConcern/SuccessModal';
import { useLanguage } from '../../hooks/useLanguage';

export interface FormData {
  title: string;
  description: string;
  category: string;
  location: string;
  images: File[];
  language: 'en' | 'hi' | 'mr';
}

export interface SubmissionResponse {
  success: boolean;
  ticketId: string;
  message: string;
}

export function RaiseConcern({ onBackClick }: { onBackClick?: () => void }) {
  const [formData, setFormData] = useState<FormData>({
    title: '',
    description: '',
    category: '',
    location: '',
    images: [],
    language: 'en'
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [submissionData, setSubmissionData] = useState<SubmissionResponse | null>(null);
  const { t, changeLanguage, currentLanguage } = useLanguage();
  const formRef = useRef<HTMLDivElement>(null);

  const handleFormChange = (newData: Partial<FormData>) => {
    setFormData((prev) => ({
      ...prev,
      ...newData,
      language: currentLanguage as 'en' | 'hi' | 'mr'
    }));
  };

  const handleSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      // API call to backend
      const response = await fetch('/api/issue/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: data.title,
          description: data.description,
          category: data.category,
          location: data.location,
          language: data.language,
          userId: localStorage.getItem('userId'), // Get from auth context in production
        }),
      });

      if (!response.ok) throw new Error('Submission failed');

      const result = await response.json();
      setSubmissionData({
        success: true,
        ticketId: result.issueId,
        message: t.successMessage || 'Your concern has been submitted successfully!'
      });
      setShowSuccess(true);

      // Reset form
      setFormData({
        title: '',
        description: '',
        category: '',
        location: '',
        images: [],
        language: currentLanguage as 'en' | 'hi' | 'mr'
      });
    } catch (error) {
      console.error('Submission error:', error);
      setSubmissionData({
        success: false,
        ticketId: '',
        message: t.errorMessage || 'Failed to submit. Please try again.'
      });
      setShowSuccess(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-background text-foreground">
      {/* Hero Section */}
      <div className="relative w-full pt-24 pb-16 px-6 lg:px-12 bg-gradient-to-b from-secondary/20 to-background">
        <div className="container mx-auto max-w-5xl">
          <button
            onClick={onBackClick}
            className="mb-8 px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            ← {t.back || 'Back'}
          </button>

          <h1
            className="mb-4 leading-tight tracking-tight text-primary"
            style={{
              fontFamily: "'Poppins', sans-serif",
              fontSize: 'clamp(2.5rem, 6vw, 4rem)',
              fontWeight: 700,
              letterSpacing: '-0.02em'
            }}
          >
            {t.raiseTitle || 'Raise a Civic Concern'}
          </h1>

          <p
            className="mb-8 max-w-2xl text-foreground/75 leading-relaxed"
            style={{
              fontFamily: "'Poppins', sans-serif",
              fontSize: 'clamp(0.95rem, 2vw, 1.125rem)',
              fontWeight: 400
            }}
          >
            {t.raiseSubtitle || 'Report issues in your area to help us build a better community.'}
          </p>

          {/* Language Selector */}
          <div className="flex gap-3">
            {(['en', 'hi', 'mr'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => changeLanguage(lang)}
                className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                  currentLanguage === lang
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-secondary text-secondary-foreground hover:bg-accent'
                }`}
              >
                {lang === 'en' ? 'English' : lang === 'hi' ? 'हिंदी' : 'मराठी'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content - Clean Single Form Layout */}
      <div className="container mx-auto max-w-2xl px-6 lg:px-12 py-12" ref={formRef}>
        <IssueReportForm
          onSubmit={handleSubmit}
          onChange={handleFormChange}
          isLoading={isSubmitting}
          initialData={formData}
          language={currentLanguage as 'en' | 'hi' | 'mr'}
          translations={t}
        />
      </div>

      {/* Success Modal */}
      {showSuccess && submissionData && (
        <SuccessModal
          isSuccess={submissionData.success}
          ticketId={submissionData.ticketId}
          message={submissionData.message}
          onClose={() => {
            setShowSuccess(false);
            onBackClick?.();
          }}
          translations={t}
        />
      )}
    </div>
  );
}
