import React, { useState } from 'react';
import {
  AlertCircle,
  Download,
  Gift,
  ImagePlus,
  Loader2,
  RefreshCw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  generateGiftPreview,
  generatePersonalizedIdeas,
  PersonalizedGiftError,
  PersonalizedGiftIdea,
  PersonalizedGiftInput,
  PersonalizedGiftType,
} from '../services/personalizedGifts';

const OCCASIONS = [
  { id: 'birthday', label: 'Birthday' },
  { id: 'anniversary', label: 'Anniversary' },
  { id: 'graduation', label: 'Graduation' },
  { id: 'wedding', label: 'Wedding' },
  { id: 'thank-you', label: 'Thank you' },
  { id: 'spontaneous', label: 'Just because' },
  { id: 'housewarming', label: 'Housewarming' },
  { id: 'holiday', label: 'Holiday' },
];

const GIFT_TYPES: { id: PersonalizedGiftType; label: string }[] = [
  { id: 'surprise-me', label: 'Surprise me' },
  { id: 'mug', label: 'Mug' },
  { id: 't-shirt', label: 'T-shirt' },
  { id: 'bracelet', label: 'Bracelet' },
  { id: 'necklace', label: 'Necklace' },
  { id: 'custom-text', label: 'Custom text gift' },
];

const RELATIONSHIPS = [
  { id: 'partner', label: 'Partner' },
  { id: 'friend', label: 'Friend' },
  { id: 'parent', label: 'Parent' },
  { id: 'sibling', label: 'Sibling' },
  { id: 'colleague', label: 'Colleague' },
  { id: 'other', label: 'Other' },
] as const;

function getUserError(error: unknown): string {
  if (error instanceof PersonalizedGiftError) {
    if (error.code === 'QUOTA_EXCEEDED') {
      return 'Cloudflare’s daily AI quota has been reached. Try again after the quota resets.';
    }
    if (error.code === 'RATE_LIMITED') {
      return 'Too many requests from this connection. Please wait a little and try again.';
    }
    if (error.code === 'AI_NOT_CONFIGURED') {
      return 'The AI service is not configured. Check the server’s Cloudflare environment settings.';
    }
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

function getGiftTypeLabel(giftType: string): string {
  return GIFT_TYPES.find((item) => item.id === giftType)?.label || giftType;
}

export const PersonalizedGiftsPage: React.FC = () => {
  const [formData, setFormData] = useState<PersonalizedGiftInput>({
    relationship: 'partner',
    occasion: 'birthday',
    description: '',
    personalizationText: '',
    giftType: 'surprise-me',
  });
  const [ideas, setIdeas] = useState<PersonalizedGiftIdea[]>([]);
  const [images, setImages] = useState<Record<number, string>>({});
  const [imageErrors, setImageErrors] = useState<Record<number, string>>({});
  const [ideaError, setIdeaError] = useState('');
  const [isLoadingIdeas, setIsLoadingIdeas] = useState(false);
  const [loadingImageIndex, setLoadingImageIndex] = useState<number | null>(null);

  const updateForm = <K extends keyof PersonalizedGiftInput>(
    field: K,
    value: PersonalizedGiftInput[K],
  ) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const handleGenerateIdeas = async (event?: React.FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    setIsLoadingIdeas(true);
    setIdeaError('');

    try {
      const nextIdeas = await generatePersonalizedIdeas({
        ...formData,
        description: formData.description.trim(),
        personalizationText: formData.personalizationText.trim(),
      });
      setIdeas(nextIdeas);
      setImages({});
      setImageErrors({});
    } catch (error) {
      setIdeaError(getUserError(error));
    } finally {
      setIsLoadingIdeas(false);
    }
  };

  const handleGeneratePreview = async (idea: PersonalizedGiftIdea, index: number) => {
    setLoadingImageIndex(index);
    setImageErrors((current) => ({ ...current, [index]: '' }));

    try {
      const imageDataUrl = await generateGiftPreview(idea);
      setImages((current) => ({ ...current, [index]: imageDataUrl }));
    } catch (error) {
      setImageErrors((current) => ({ ...current, [index]: getUserError(error) }));
    } finally {
      setLoadingImageIndex(null);
    }
  };

  const handleDownload = (imageDataUrl: string, title: string) => {
    const link = document.createElement('a');
    link.href = imageDataUrl;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'gift-preview'}.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="min-h-screen bg-giftly-bg pb-20 pt-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <section className="relative mb-10 overflow-hidden rounded-[2rem] border border-giftly-border bg-gradient-to-br from-white via-giftly-pink-light/70 to-giftly-lavender-light p-6 shadow-card sm:p-10 lg:p-12">
          <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-giftly-lavender/50 blur-3xl" />
          <div className="relative max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-giftly-purple/15 bg-white/80 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-giftly-purple">
              <Sparkles className="h-3.5 w-3.5" />
              Made just for them
            </div>
            <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-giftly-dark sm:text-5xl">
              Turn your story into a <span className="text-giftly-purple">personal gift.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-giftly-muted sm:text-base">
              Tell us who it is for and what makes them special. Get three custom gift ideas,
              then create a preview only for the idea you love.
            </p>
          </div>
          <div className="absolute bottom-6 right-7 hidden rotate-6 rounded-3xl border border-white/80 bg-white/75 p-4 text-giftly-purple shadow-soft sm:block">
            <Gift className="h-10 w-10" />
          </div>
        </section>

        <section className="grid items-start gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <form
            onSubmit={handleGenerateIdeas}
            className="space-y-5 rounded-3xl border border-giftly-border bg-white p-5 shadow-card sm:p-7"
          >
            <div>
              <h2 className="font-display text-xl font-extrabold text-giftly-dark">Tell us about them</h2>
              <p className="mt-1 text-xs leading-relaxed text-giftly-muted">
                A few details help us make the ideas feel personal.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <label className="block text-xs font-bold text-giftly-dark">
                Your relationship
                <select
                  value={formData.relationship}
                  onChange={(event) => updateForm('relationship', event.target.value as PersonalizedGiftInput['relationship'])}
                  className="mt-2 w-full rounded-xl border border-giftly-border bg-slate-50 px-3.5 py-3 text-sm font-medium outline-none transition focus:border-giftly-purple focus:bg-white"
                >
                  {RELATIONSHIPS.map((relationship) => (
                    <option key={relationship.id} value={relationship.id}>{relationship.label}</option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-bold text-giftly-dark">
                Occasion
                <select
                  value={formData.occasion}
                  onChange={(event) => updateForm('occasion', event.target.value)}
                  className="mt-2 w-full rounded-xl border border-giftly-border bg-slate-50 px-3.5 py-3 text-sm font-medium outline-none transition focus:border-giftly-purple focus:bg-white"
                >
                  {OCCASIONS.map((occasion) => (
                    <option key={occasion.id} value={occasion.id}>{occasion.label}</option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-bold text-giftly-dark sm:col-span-2 lg:col-span-1 xl:col-span-2">
                Gift type
                <select
                  value={formData.giftType}
                  onChange={(event) => updateForm('giftType', event.target.value as PersonalizedGiftType)}
                  className="mt-2 w-full rounded-xl border border-giftly-border bg-slate-50 px-3.5 py-3 text-sm font-medium outline-none transition focus:border-giftly-purple focus:bg-white"
                >
                  {GIFT_TYPES.map((giftType) => (
                    <option key={giftType.id} value={giftType.id}>{giftType.label}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-xs font-bold text-giftly-dark">
              Describe the recipient
              <textarea
                required
                minLength={10}
                maxLength={1000}
                rows={5}
                value={formData.description}
                onChange={(event) => updateForm('description', event.target.value)}
                placeholder="What do they love? What are they like? Share a memory, their hobbies, or what makes them smile..."
                className="mt-2 w-full resize-y rounded-xl border border-giftly-border bg-slate-50 px-3.5 py-3 text-sm font-normal leading-relaxed outline-none transition placeholder:text-giftly-muted/70 focus:border-giftly-purple focus:bg-white"
              />
              <span className="mt-1 block text-right text-[11px] font-normal text-giftly-muted">
                {formData.description.length}/1000
              </span>
            </label>

            <label className="block text-xs font-bold text-giftly-dark">
              Names, initials, or a short message <span className="font-normal text-giftly-muted">(optional)</span>
              <input
                maxLength={120}
                value={formData.personalizationText}
                onChange={(event) => updateForm('personalizationText', event.target.value)}
                placeholder="e.g. Maya + Sami, M&S, or Always together"
                className="mt-2 w-full rounded-xl border border-giftly-border bg-slate-50 px-3.5 py-3 text-sm font-normal outline-none transition placeholder:text-giftly-muted/70 focus:border-giftly-purple focus:bg-white"
              />
            </label>

            {ideaError && (
              <div role="alert" className="flex gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <span>{ideaError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoadingIdeas}
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-giftly-purple to-giftly-lavender-dark px-5 py-3.5 text-sm font-bold text-white shadow-soft transition hover:shadow-hover disabled:cursor-wait disabled:opacity-70"
            >
              {isLoadingIdeas ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              {isLoadingIdeas ? 'Dreaming up ideas...' : ideas.length > 0 ? 'Regenerate ideas' : 'Create my gift ideas'}
            </button>
            <p className="text-center text-[11px] leading-relaxed text-giftly-muted">
              Your description and personalization text are sent to Cloudflare Workers AI to create ideas and previews.
            </p>
          </form>

          <div className="min-w-0">
            {ideas.length === 0 ? (
              <div className="flex min-h-[360px] flex-col items-center justify-center rounded-3xl border border-dashed border-giftly-lavender bg-white/60 px-6 py-12 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-giftly-lavender-light text-giftly-purple">
                  <Sparkles className="h-8 w-8" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-giftly-dark">Your ideas will appear here</h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-giftly-muted">
                  Fill in the details, and we’ll create three thoughtful directions for a one-of-a-kind gift.
                </p>
              </div>
            ) : (
              <div>
                <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <div>
                    <p className="mb-1 text-xs font-bold uppercase tracking-wider text-giftly-purple">Three thoughtful directions</p>
                    <h2 className="font-display text-2xl font-extrabold text-giftly-dark">Choose your favorite</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleGenerateIdeas()}
                    disabled={isLoadingIdeas}
                    className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-giftly-border bg-white px-4 py-2 text-xs font-bold text-giftly-purple transition hover:border-giftly-purple disabled:opacity-60 sm:self-auto"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isLoadingIdeas ? 'animate-spin' : ''}`} />
                    Regenerate
                  </button>
                </div>

                {ideaError && (
                  <div role="alert" className="mb-4 flex gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                    <span>{ideaError}</span>
                  </div>
                )}

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {ideas.map((idea, index) => (
                    <article key={`${index}-${idea.title}`} className="overflow-hidden rounded-3xl border border-giftly-border bg-white shadow-card">
                      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-br from-giftly-pink-light via-white to-giftly-lavender-light">
                        {images[index] ? (
                          <img
                            src={images[index]}
                            alt={`AI-generated preview of ${idea.title}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex flex-col items-center px-5 text-center text-giftly-purple/70">
                            {loadingImageIndex === index ? (
                              <Loader2 className="mb-3 h-9 w-9 animate-spin" />
                            ) : (
                              <ImagePlus className="mb-3 h-9 w-9" />
                            )}
                            <span className="text-xs font-semibold">
                              {loadingImageIndex === index ? 'Creating your preview...' : 'Preview generated only when you ask'}
                            </span>
                          </div>
                        )}
                        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-giftly-purple shadow-sm">
                          {getGiftTypeLabel(idea.giftType)}
                        </span>
                      </div>

                      <div className="space-y-4 p-4">
                        <div>
                          <h3 className="font-display text-lg font-extrabold leading-snug text-giftly-dark">{idea.title}</h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-giftly-muted">{idea.description}</p>
                        </div>

                        <div className="rounded-2xl border border-giftly-lavender/70 bg-giftly-lavender-light/60 p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-giftly-purple">Exact personalization text</p>
                          <p className="mt-1 text-sm font-semibold text-giftly-dark">
                            {idea.personalizationText || 'No lettering requested'}
                          </p>
                        </div>

                        {imageErrors[index] && (
                          <div role="alert" className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-[11px] leading-relaxed text-red-800">
                            <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                            <span>{imageErrors[index]}</span>
                          </div>
                        )}

                        <div className="flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() => void handleGeneratePreview(idea, index)}
                            disabled={loadingImageIndex !== null || isLoadingIdeas}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-giftly-purple px-4 py-2.5 text-xs font-bold text-white shadow-soft transition hover:bg-giftly-purple-hover disabled:cursor-wait disabled:opacity-60"
                          >
                            {loadingImageIndex === index ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : images[index] ? (
                              <RefreshCw className="h-3.5 w-3.5" />
                            ) : (
                              <Sparkles className="h-3.5 w-3.5" />
                            )}
                            {loadingImageIndex === index ? 'Generating...' : images[index] ? 'Regenerate preview' : 'Generate preview'}
                          </button>

                          {images[index] && (
                            <>
                              <p className="text-center text-[10px] leading-relaxed text-giftly-muted">
                                AI-generated preview; lettering may differ from the exact text shown above.
                              </p>
                              <button
                                type="button"
                                onClick={() => handleDownload(images[index], idea.title)}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-giftly-border bg-white px-4 py-2.5 text-xs font-bold text-giftly-dark transition hover:border-giftly-purple hover:text-giftly-purple"
                              >
                                <Download className="h-3.5 w-3.5" />
                                Download preview
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
