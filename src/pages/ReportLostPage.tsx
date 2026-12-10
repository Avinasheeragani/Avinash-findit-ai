import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Lock,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { useFindIt } from '../context/FindItContext';
import type { ImageAnalysisResult, ItemCategory, LostFoundItem, MatchResult } from '../types/findit';
import { ItemVisual } from '../components/ItemVisual';

const CATEGORIES: ItemCategory[] = [
  'Electronics',
  'Wallets',
  'Identity Cards',
  'Books',
  'Bags',
  'Keys',
  'Clothing',
  'Accessories',
  'Other',
];

export const ReportLostPage: React.FC = () => {
  const {
    locations,
    submitLostReport,
    items,
    openVerificationForMatch,
    pushToast,
    setActivePage,
  } = useFindIt();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Wallets');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | undefined>(undefined);
  const [imageAnalysis, setImageAnalysis] = useState<ImageAnalysisResult | undefined>(undefined);
  const [analyzingImage, setAnalyzingImage] = useState(false);

  const [date, setDate] = useState('2026-12-10');
  const [time, setTime] = useState('12:00');
  const [locationId, setLocationId] = useState(locations[0]?.id || 'loc_library');
  const [color, setColor] = useState('Black');
  const [brandModel, setBrandModel] = useState('');

  const [hiddenCharacteristics, setHiddenCharacteristics] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    item: LostFoundItem;
    topMatches: MatchResult[];
  } | null>(null);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      pushToast('Unsupported File', 'Please upload a PNG, JPG, or WEBP image.', 'warning');
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      setImageUrl(dataUrl);
      setAnalyzingImage(true);
      try {
        const res = await fetch('/api/ai/analyze-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: dataUrl,
            mimeType: file.type,
            hintTitle: title,
            categoryHint: category,
            colourHint: color,
          }),
        });
        const raw = await res.json();
        const analysis: ImageAnalysisResult = {
          mode: raw.analysisMode === 'LIVE_AI' ? 'LIVE AI' : 'DEMO',
          category: raw.category || category,
          primaryColors: [raw.color || color],
          shapeAndAppearance: raw.object || '',
          brandOrModel: raw.brand || 'Unidentifiable',
          identifyingCharacteristics: Array.isArray(raw.features) ? raw.features : [],
          featureSummary: raw.summary || 'Image analyzed.',
          keywords: [],
          confidenceNote: '',
        };
        setImageAnalysis(analysis);
        if (analysis.primaryColors?.[0]) {
          setColor(analysis.primaryColors[0]);
        }
        if (analysis.brandOrModel && analysis.brandOrModel !== 'Unidentifiable' && !brandModel) {
          setBrandModel(analysis.brandOrModel);
        }
        pushToast(
          `Image Analyzed (${analysis.mode})`,
          analysis.featureSummary,
          'info'
        );
      } catch {
        pushToast('Image Preview Saved', 'Visual analysis skipped; proceeding with manual details.', 'warning');
      } finally {
        setAnalyzingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const validateStep = (targetStep: 2 | 3) => {
    if (step === 1) {
      if (title.trim().length < 3) {
        pushToast('Missing Item Name', 'Please enter a descriptive item title (at least 3 characters).', 'warning');
        return;
      }
      if (description.trim().length < 10) {
        pushToast('Short Description', 'Please describe the item in at least 10 characters.', 'warning');
        return;
      }
    }
    if (step === 2 && targetStep === 3) {
      if (!date || !color.trim()) {
        pushToast('Required Fields', 'Please provide the date lost and primary colour.', 'warning');
        return;
      }
    }
    setStep(targetStep);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hiddenCharacteristics.trim().length < 6) {
      pushToast(
        'Hidden Trait Required',
        'Provide at least one private identifying trait for ownership verification.',
        'warning'
      );
      return;
    }

    setSubmitting(true);
    try {
      const selectedLoc = locations.find((l) => l.id === locationId) || locations[0];
      const result = await submitLostReport({
        title: title.trim(),
        category,
        description: description.trim(),
        imageUrl: imageUrl || undefined,
        imageFile,
        imageAnalysis,
        date,
        time,
        locationId: selectedLoc.id,
        locationName: selectedLoc.name,
        color: color.trim(),
        brandModel: brandModel.trim() || 'Unspecified',
        hiddenCharacteristics: hiddenCharacteristics.trim(),
        contactInfo: contactInfo.trim() || undefined,
      } as any);
      setSubmittedResult(result);
      setStep(4);
    } catch (err: any) {
      pushToast('Submission Failed', err.message || 'Could not submit report.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Report Lost Item
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Submit your lost belonging. Our six AI agents will analyze visual cues, campus coordinates, and hidden verification markers.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { num: 1, label: 'Item & Photo' },
          { num: 2, label: 'Time & Location' },
          { num: 3, label: 'Private Verification' },
          { num: 4, label: 'AI Match Results' },
        ].map((s) => (
          <div
            key={s.num}
            className={`rounded-lg border px-3 py-2.5 text-xs font-medium ${
              step === s.num
                ? 'border-cyan-400 bg-blue-50 text-blue-800 dark:border-cyan-400/50 dark:bg-blue-950/60 dark:text-cyan-300'
                : step > s.num
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/20 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500'
            }`}
          >
            <span className="font-mono">0{s.num}.</span> {s.label}
          </div>
        ))}
      </div>

      {step < 4 && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/65 dark:shadow-xl"
        >
          {step === 1 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Item Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Black Leather Bifold Wallet"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ItemCategory)}
                    className={inputClass}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Public Item Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe visible characteristics, material, size, and general appearance (keep private details for Step 3)."
                  className={inputClass}
                />
              </div>

              {/* Drag and Drop Upload */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Item Photograph (Optional — Triggers Image Detective)
                </label>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  className="mt-1.5 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center transition-colors hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-950/70 dark:hover:border-cyan-400/50"
                >
                  {imageUrl ? (
                    <div className="w-full space-y-3">
                      <img
                        src={imageUrl}
                        alt="Uploaded preview"
                        className="mx-auto max-h-52 rounded-lg object-contain"
                      />
                      {analyzingImage && (
                        <p className="text-xs text-cyan-700 dark:text-cyan-300">
                          Image Detective is analyzing visual features...
                        </p>
                      )}
                      {imageAnalysis && (
                        <div className="rounded-lg border border-cyan-200 bg-white p-3 text-left text-xs dark:border-cyan-500/25 dark:bg-slate-900/90">
                          <p className="font-semibold text-cyan-700 dark:text-cyan-300">
                            Visual Inspection ({imageAnalysis.mode}) · {imageAnalysis.category}
                          </p>
                          <p className="mt-1 text-slate-700 dark:text-slate-300">{imageAnalysis.featureSummary}</p>
                          <p className="mt-1 text-slate-600 dark:text-slate-400">
                            Colours: {imageAnalysis.primaryColors.join(', ')} · Traits: {imageAnalysis.identifyingCharacteristics.join(', ')}
                          </p>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setImageUrl('');
                          setImageAnalysis(undefined);
                        }}
                        className="text-xs text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                      >
                        Remove Photograph
                      </button>
                    </div>
                  ) : (
                    <>
                      <UploadCloud className="h-8 w-8 text-cyan-700 dark:text-cyan-400" />
                      <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                        Drag and drop an image here, or browse
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Supports JPG, PNG, WEBP · Analyzed server-side for visual traits
                      </p>
                      <label className="mt-4 cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-cyan-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-300 dark:hover:bg-slate-800">
                        <Camera className="mr-1.5 inline h-3.5 w-3.5" />
                        Select Image
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleFile(f);
                          }}
                        />
                      </label>
                    </>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => validateStep(2)}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  Continue to Location &amp; Attributes
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Date Lost *
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Approximate Time
                  </label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Campus Location *
                </label>
                <select
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                  className={inputClass}
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.buildingType})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Primary Colour *
                  </label>
                  <input
                    type="text"
                    required
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="e.g. Black, Cobalt Blue, Silver"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Brand or Model
                  </label>
                  <input
                    type="text"
                    value={brandModel}
                    onChange={(e) => setBrandModel(e.target.value)}
                    placeholder="e.g. Apple, Casio fx-991EX, Hydro-Core"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => validateStep(3)}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  Continue to Verification Security
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs text-slate-700 dark:border-blue-500/30 dark:bg-blue-950/35 dark:text-slate-300">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-cyan-400" />
                <p>
                  <strong className="text-slate-900 dark:text-white">Private Security Vault:</strong> Unique identifying characteristics and contact details are NEVER displayed publicly. Our Ownership Verification Agent uses these traits to verify true claimants.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Unique Identifying Characteristics (Hidden from Public) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={hiddenCharacteristics}
                  onChange={(e) => setHiddenCharacteristics(e.target.value)}
                  placeholder="e.g. Gold initials A.P. embossed inside, Mars Rover sticker on underside, lock-screen wallpaper, or contents inside pocket."
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Optional Contact Information (Private — Admin &amp; Match Alerts Only)
                </label>
                <input
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="Campus email or phone number"
                  className={inputClass}
                />
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 dark:to-cyan-500 px-6 py-2.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {submitting ? 'Running 6-Agent Investigation...' : 'Submit & Search for Matches'}
                </button>
              </div>
            </div>
          )}
        </form>
      )}

      {step === 4 && submittedResult && (
        <div className="space-y-6 rounded-2xl border border-cyan-200 bg-white p-6 shadow-xs dark:border-cyan-500/30 dark:bg-slate-900/70">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Report Saved &amp; Analyzed by 6 AI Agents
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Case Reference: {submittedResult.item.id} · Status: {submittedResult.item.status}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('ai-detective')}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-cyan-700 hover:bg-slate-100 dark:border-slate-700 dark:text-cyan-300 dark:hover:bg-slate-800"
            >
              Inspect Agent Logs
            </button>
          </div>

          {submittedResult.topMatches.length > 0 ? (
            <div className="space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Potential Found-Item Matches ({submittedResult.topMatches.length})
              </h3>
              {submittedResult.topMatches.map((match) => {
                const foundItem = items.find((i) => i.id === match.foundItemId);
                if (!foundItem) return null;
                return (
                  <div
                    key={match.id}
                    className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/70 md:grid-cols-12"
                  >
                    <div className="overflow-hidden rounded-lg md:col-span-3">
                      <ItemVisual
                        imageUrl={foundItem.imageUrl}
                        title={foundItem.title}
                        category={foundItem.category}
                        color={foundItem.color}
                        className="h-32 w-full"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-6">
                      <p className="text-xs text-cyan-700 dark:text-cyan-300">
                        Found Item · {foundItem.locationName} · {foundItem.date}
                      </p>
                      <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                        {foundItem.title}
                      </h4>
                      <p className="text-xs text-slate-700 dark:text-slate-300">{match.explanation}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Matching traits: {match.matchingTraits.join(' · ')}
                      </p>
                    </div>
                    <div className="flex flex-col items-end justify-between md:col-span-3">
                      <div className="text-right">
                        <p className="text-xs text-slate-600 dark:text-slate-400">Confidence</p>
                        <p className="font-mono text-2xl font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
                          {match.confidenceScore}%
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openVerificationForMatch(match)}
                        className="w-full rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                      >
                        Verify Ownership
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center dark:border-slate-800 dark:bg-slate-950/60">
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                No Immediate Found Matches Yet
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Your lost report is actively monitored by Recovery Coordinator. You will receive an instant notification when a matching found item arrives.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
