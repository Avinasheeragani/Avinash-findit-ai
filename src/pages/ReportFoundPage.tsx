import React, { useState } from 'react';
import { Camera, CheckCircle2, Shield, Sparkles, UploadCloud } from 'lucide-react';
import { useFindIt } from '../context/FindItContext';
import type { ImageAnalysisResult, ItemCategory, LostFoundItem, MatchResult } from '../types/findit';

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

export const ReportFoundPage: React.FC = () => {
  const { locations, submitFoundReport, pushToast, setActivePage } = useFindIt();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | undefined>(undefined);
  const [imageAnalysis, setImageAnalysis] = useState<ImageAnalysisResult | undefined>(undefined);
  const [analyzingImage, setAnalyzingImage] = useState(false);

  const [date, setDate] = useState('2026-12-10');
  const [time, setTime] = useState('12:30');
  const [locationId, setLocationId] = useState(locations[0]?.id || 'loc_library');
  const [storageLocation, setStorageLocation] = useState('');
  const [color, setColor] = useState('Black');
  const [brandModel, setBrandModel] = useState('');
  const [hiddenCharacteristics, setHiddenCharacteristics] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{
    item: LostFoundItem;
    topMatches: MatchResult[];
  } | null>(null);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      pushToast('Unsupported File', 'Please upload an image file.', 'warning');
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
        if (analysis.primaryColors?.[0]) setColor(analysis.primaryColors[0]);
        if (analysis.brandOrModel && analysis.brandOrModel !== 'Unidentifiable' && !brandModel) {
          setBrandModel(analysis.brandOrModel);
        }
        pushToast(`Found Photo Analyzed (${analysis.mode})`, analysis.featureSummary, 'info');
      } finally {
        setAnalyzingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || description.trim().length < 10 || !storageLocation.trim()) {
      pushToast('Validation Required', 'Please fill item name, description, and current storage location.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const selectedLoc = locations.find((l) => l.id === locationId) || locations[0];
      const result = await submitFoundReport({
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
        storageLocation: storageLocation.trim(),
        color: color.trim(),
        brandModel: brandModel.trim() || 'Unspecified',
        hiddenCharacteristics: hiddenCharacteristics.trim() || undefined,
      } as any);
      setSubmitted(result);
    } catch (err: any) {
      pushToast('Submission Failed', err.message || 'Could not submit found report.', 'error');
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
          Report Found Item
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Log an item you discovered on campus. FindIt AI automatically compares it against open lost reports without leaking private traits.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-cyan-200 bg-cyan-50/60 p-4 text-xs text-slate-700 dark:border-cyan-500/25 dark:bg-slate-900/70 dark:text-slate-300">
        <Shield className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-400" />
        <p>
          <strong className="text-slate-900 dark:text-white">Privacy Protection:</strong> Finder contact details and specific internal verification clues are hidden from public listings and reserved for Administrator verification.
        </p>
      </div>

      {submitted ? (
        <div className="space-y-4 rounded-2xl border border-emerald-300 bg-white p-6 shadow-xs dark:border-emerald-500/30 dark:bg-slate-900/70">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Found Item Registered &amp; Matched
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Storage Desk: {submitted.item.storageLocation} · {submitted.topMatches.length} potential owner match(es) detected
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActivePage('find-item')}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              Inspect Match Results
            </button>
            <button
              type="button"
              onClick={() => {
                setSubmitted(null);
                setTitle('');
                setDescription('');
                setImageUrl('');
                setImageAnalysis(undefined);
                setStorageLocation('');
                setHiddenCharacteristics('');
              }}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Report Another Found Item
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/65 dark:shadow-xl"
        >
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
                placeholder="e.g. Blue Stainless Steel Water Bottle"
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
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Public Description *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="General outward appearance without giving away unique verification marks..."
              className={inputClass}
            />
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center dark:border-slate-700 dark:bg-slate-950/70"
          >
            {imageUrl ? (
              <div className="w-full space-y-2">
                <img src={imageUrl} alt="Found preview" className="mx-auto max-h-48 rounded-lg object-contain" />
                {analyzingImage && <p className="text-xs text-cyan-700 dark:text-cyan-300">Analyzing photograph...</p>}
                {imageAnalysis && (
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    {imageAnalysis.mode}: {imageAnalysis.featureSummary}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setImageUrl('');
                    setImageAnalysis(undefined);
                  }}
                  className="text-xs text-rose-600 dark:text-rose-400"
                >
                  Remove Photo
                </button>
              </div>
            ) : (
              <>
                <UploadCloud className="h-7 w-7 text-cyan-700 dark:text-cyan-400" />
                <p className="mt-2 text-xs text-slate-700 dark:text-slate-300">
                  Upload or drag a photo of the found item
                </p>
                <label className="mt-3 cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-cyan-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-300 dark:hover:bg-slate-800">
                  <Camera className="mr-1.5 inline h-3.5 w-3.5" />
                  Choose Image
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Date Found *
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
                Time Found
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Primary Colour *
              </label>
              <input
                type="text"
                required
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Found Location *
              </label>
              <select
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className={inputClass}
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Current Storage Location *
              </label>
              <input
                type="text"
                required
                value={storageLocation}
                onChange={(e) => setStorageLocation(e.target.value)}
                placeholder="e.g. Library Level 1 Security Desk — Locker B4"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Brand / Model
              </label>
              <input
                type="text"
                value={brandModel}
                onChange={(e) => setBrandModel(e.target.value)}
                placeholder="Optional"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Additional Private Notes (Admin Only)
              </label>
              <input
                type="text"
                value={hiddenCharacteristics}
                onChange={(e) => setHiddenCharacteristics(e.target.value)}
                placeholder="Unique markings visible only to staff"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 dark:to-cyan-500 px-6 py-2.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {submitting ? 'Matching Against Lost Reports...' : 'Submit Found Report'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
