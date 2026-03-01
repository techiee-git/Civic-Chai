import { useState } from 'react';
import { FormData } from '../RaiseConcern';
import { VoiceInputField } from './VoiceInputField';

interface Translations {
  [key: string]: string;
}

interface IssueReportFormProps {
  onSubmit: (data: FormData) => void;
  onChange: (data: Partial<FormData>) => void;
  isLoading: boolean;
  initialData: FormData;
  language: 'en' | 'hi' | 'mr';
  translations: Translations;
}

const CATEGORIES = {
  en: ['Garbage', 'Water', 'Roads', 'Electricity', 'Traffic', 'Other'],
  hi: ['कचरा', 'पानी', 'सड़कें', 'बिजली', 'ट्रैफिक', 'अन्य'],
  mr: ['कचरा', 'पाणी', 'रस्त्यांचे', 'विजेचा', 'रहदारी', 'इतर']
};

/**
 * Smart Issue Reporting Form with Voice Input
 * Features:
 * - Microphone icon in title field
 * - Microphone icon in description field (sends to /api/classify for category auto-fill)
 * - Microphone icon in location field
 * - Image upload (multi-file)
 * - Professional, minimal layout
 */
export function IssueReportForm({
  onSubmit,
  onChange,
  isLoading,
  initialData,
  language,
  translations
}: IssueReportFormProps) {
  const [formData, setFormData] = useState<FormData>(initialData);
  const [imagePreview, setImagePreview] = useState<string[]>([]);
  const [listeningField, setListeningField] = useState<'title' | 'description' | 'location' | null>(null);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    const updated = { ...formData, [name]: value };
    setFormData(updated);
    onChange(updated);
  };

  // Handle title microphone input
  const handleTitleVoice = (transcript: string) => {
    const updated = { ...formData, title: transcript };
    setFormData(updated);
    onChange(updated);
  };

  // Handle description microphone input + auto-classify
  const handleDescriptionVoice = async (transcript: string) => {
    const updated = { ...formData, description: transcript };
    setFormData(updated);
    onChange(updated);

    // Send description to backend for Gemini classification
    try {
      const response = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: transcript, language })
      });

      if (response.ok) {
        const result = await response.json();
        if (result.category) {
          const updatedWithCategory = { ...updated, category: result.category };
          setFormData(updatedWithCategory);
          onChange(updatedWithCategory);
        }
      }
    } catch (error) {
      console.error('Classification error:', error);
    }
  };

  // Handle location microphone input
  const handleLocationVoice = (transcript: string) => {
    const updated = { ...formData, location: transcript };
    setFormData(updated);
    onChange(updated);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newFiles = [...formData.images, ...files];

    // Limit to 5 images
    if (newFiles.length > 5) {
      alert(translations.maxImages || 'Maximum 5 images allowed');
      return;
    }

    setFormData((prev) => ({ ...prev, images: newFiles }));
    onChange({ images: newFiles });

    // Create previews
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreview((prev) => [...prev, event.target?.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    const updated = formData.images.filter((_, i) => i !== index);
    setFormData((prev) => ({ ...prev, images: updated }));
    onChange({ images: updated });
    setImagePreview((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAutoDetectLocation = async () => {
    if (!navigator.geolocation) {
      alert(translations.geolocationNotSupported || 'Geolocation not supported');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          // Reverse geocoding with English language
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=en`
          );
          const data = await response.json();
          const location = data.address?.city || data.address?.town || data.name || `${latitude}, ${longitude}`;

          const updated = { ...formData, location };
          setFormData(updated);
          onChange(updated);
        } catch {
          // Fallback to coordinates
          const updated = { ...formData, location: `${latitude}, ${longitude}` };
          setFormData(updated);
          onChange(updated);
        }
      },
      () => {
        alert(translations.locationAccessDenied || 'Unable to access location');
      }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.title.trim()) {
      alert(translations.titleRequired || 'Title is required');
      return;
    }
    if (!formData.description.trim()) {
      alert(translations.descriptionRequired || 'Description is required');
      return;
    }
    if (!formData.category) {
      alert(translations.categoryRequired || 'Please select a category');
      return;
    }
    if (!formData.location.trim()) {
      alert(translations.locationRequired || 'Location is required');
      return;
    }

    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Title Input with Microphone */}
      <VoiceInputField
        label={translations.title || 'Concern Title'}
        placeholder={translations.titlePlaceholder || 'e.g., Pothole on Main Street'}
        value={formData.title}
        onChange={handleInputChange}
        onVoiceInput={handleTitleVoice}
        language={language}
        fieldName="title"
        listeningField={listeningField}
        setListeningField={setListeningField}
      />

      {/* Description Textarea with Microphone */}
      <VoiceInputField
        label={translations.description || 'Description'}
        placeholder={translations.descriptionPlaceholder || 'Describe the issue in detail...'}
        value={formData.description}
        onChange={handleInputChange}
        onVoiceInput={handleDescriptionVoice}
        language={language}
        fieldName="description"
        listeningField={listeningField}
        setListeningField={setListeningField}
        isTextarea={true}
      />

      {/* Category Dropdown */}
      <div>
        <label className="block text-sm font-medium mb-2 text-foreground">
          {translations.category || 'Category'}
          <span className="text-destructive ml-1">*</span>
        </label>
        <select
          name="category"
          value={formData.category}
          onChange={handleInputChange}
          className="w-full px-4 py-3 rounded-lg bg-input-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
        >
          <option value="">{translations.selectCategory || 'Select a category...'}</option>
          {CATEGORIES[language].map((cat, idx) => (
            <option key={idx} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Location Input with Microphone and GPS Button */}
      <div>
        <label className="block text-sm font-medium mb-2 text-foreground">
          {translations.location || 'Location'}
          <span className="text-destructive ml-1">*</span>
        </label>
        <div className="flex gap-2">
          <div className="flex-1">
            <VoiceInputField
              label=""
              placeholder={translations.locationPlaceholder || 'Enter location or address'}
              value={formData.location}
              onChange={handleInputChange}
              onVoiceInput={handleLocationVoice}
              language={language}
              fieldName="location"
              listeningField={listeningField}
              setListeningField={setListeningField}
              showLabel={false}
            />
          </div>
          <button
            type="button"
            onClick={handleAutoDetectLocation}
            className="px-4 py-3 rounded-lg bg-secondary text-secondary-foreground font-medium hover:bg-accent hover:text-accent-foreground transition-all whitespace-nowrap"
            title={translations.autoDetect || 'Auto Detect Location'}
          >
            📍 {translations.autoDetect || 'Detect'}
          </button>
        </div>
      </div>

      {/* Image Upload */}
      <div>
        <label className="block text-sm font-medium mb-2 text-foreground">
          {translations.uploadImages || 'Upload Images'} ({formData.images.length}/5)
        </label>
        <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary/50 transition-colors cursor-pointer">
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
            id="image-upload"
          />
          <label htmlFor="image-upload" className="cursor-pointer">
            <div className="text-muted-foreground">
              <svg
                className="w-8 h-8 mx-auto mb-2 opacity-50"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              <p className="text-sm">{translations.dragDrop || 'Click to upload images'}</p>
            </div>
          </label>
        </div>

        {/* Image Previews */}
        {imagePreview.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-4">
            {imagePreview.map((preview, idx) => (
              <div key={idx} className="relative group">
                <img
                  src={preview}
                  alt={`Preview ${idx}`}
                  className="w-full h-24 object-cover rounded-lg border border-border"
                />
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:shadow-lg hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? (translations.submitting || 'Submitting...') : (translations.submitConcern || 'Submit Concern')}
      </button>
    </form>
  );
}
