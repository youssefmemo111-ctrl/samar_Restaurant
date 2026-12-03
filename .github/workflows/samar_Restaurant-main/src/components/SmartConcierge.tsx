import { useState } from 'react';
import { Check, Loader2, Sparkles, UtensilsCrossed } from 'lucide-react';
import { MENU_ITEMS } from '../data/catalog';
import { TRANSLATIONS, type Language } from '../i18n';
import { useCart } from '../context/CartContext';

interface SmartConciergeProps {
  lang: Language;
}

interface PairingResult {
  pairingTitle: string;
  sommelierNote: string;
  mealId: string;
  drinkId: string;
  dessertId: string;
}

export function SmartConcierge({ lang }: SmartConciergeProps) {
  const t = TRANSLATIONS[lang];
  const { addMenuItemQuick, showToast } = useCart();

  const [moodPrompt, setMoodPrompt] = useState('');
  const [dietaryPreference, setDietaryPreference] = useState('any');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PairingResult | null>(null);
  const [comboAdded, setComboAdded] = useState(false);

  const requestRecommendation = async (overridePrompt?: string) => {
    const promptToSend = (overridePrompt ?? moodPrompt).trim();
    if (!promptToSend) return;

    if (overridePrompt) {
      setMoodPrompt(overridePrompt);
    }

    setLoading(true);
    setError(null);
    setComboAdded(false);

    try {
      const response = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moodPrompt: promptToSend,
          dietaryPreference,
          language: lang,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || t.concierge.errorFallback);
      }
      setResult(data as PairingResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.concierge.errorFallback);
    } finally {
      setLoading(false);
    }
  };

  const mealItem = result ? MENU_ITEMS.find((i) => i.id === result.mealId) : null;
  const drinkItem = result ? MENU_ITEMS.find((i) => i.id === result.drinkId) : null;
  const dessertItem = result ? MENU_ITEMS.find((i) => i.id === result.dessertId) : null;

  const comboTotal =
    (mealItem?.price ?? 0) + (drinkItem?.price ?? 0) + (dessertItem?.price ?? 0);

  const handleAddCombo = () => {
    if (mealItem) addMenuItemQuick(mealItem);
    if (drinkItem) addMenuItemQuick(drinkItem);
    if (dessertItem) addMenuItemQuick(dessertItem);
    setComboAdded(true);
    showToast(t.toast.addedToCart);
  };

  return (
    <section id="concierge" className="py-14 lg:py-20 border-b border-[#E4DDD3]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="bg-[#F2EDE6] border border-[#E4DDD3] rounded-xl p-6 sm:p-8 lg:p-10 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#9A5B25]">{t.concierge.kicker}</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#231914] text-balance">
                  {t.concierge.title}
                </h2>
                <p className="text-sm text-[#5C4D44] leading-relaxed">{t.concierge.subtitle}</p>
              </div>

              {/* Preset Mood Buttons */}
              <div className="flex flex-wrap gap-2">
                {t.concierge.presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => requestRecommendation(preset)}
                    className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E4DDD3] text-xs font-medium text-[#231914] hover:border-[#9A5B25] hover:text-[#9A5B25] transition-colors cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {/* Dietary Focus */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-medium text-[#5C4D44]">
                  {t.concierge.dietaryLabel}
                </span>
                {t.concierge.dietaryOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDietaryPreference(opt.id)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                      dietaryPreference === opt.id
                        ? 'bg-[#231914] text-white border-[#231914]'
                        : 'bg-[#FAF8F5] text-[#5C4D44] border-[#E4DDD3]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  requestRecommendation();
                }}
                className="flex flex-col sm:flex-row gap-3 pt-1"
              >
                <input
                  type="text"
                  maxLength={350}
                  value={moodPrompt}
                  onChange={(e) => setMoodPrompt(e.target.value)}
                  placeholder={t.concierge.placeholder}
                  className="flex-1 px-4 py-3 rounded-lg bg-[#FFFFFF] border border-[#E4DDD3] text-sm text-[#231914] placeholder:text-[#5C4D44]/60 focus:outline-none focus:border-[#9A5B25]"
                />
                <button
                  type="submit"
                  disabled={loading || !moodPrompt.trim()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#9A5B25] text-white text-sm font-semibold hover:bg-[#7F481A] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t.concierge.loading}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{t.concierge.submit}</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Recommendation Output Area */}
            <div className="lg:col-span-6">
              {error && (
                <div className="bg-[#FFFFFF] border border-red-300 rounded-xl p-6 text-sm text-red-800 space-y-2">
                  <p className="font-semibold">{t.concierge.errorFallback}</p>
                  <p className="text-xs text-red-700/80">{error}</p>
                </div>
              )}

              {!error && !result && !loading && (
                <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-8 flex flex-col items-center justify-center text-center min-h-[260px] space-y-3">
                  <div className="w-12 h-12 rounded-full bg-[#F2EDE6] border border-[#E4DDD3] flex items-center justify-center text-[#9A5B25]">
                    <UtensilsCrossed className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-medium text-[#231914] max-w-sm">
                    {t.concierge.subtitle}
                  </p>
                </div>
              )}

              {loading && (
                <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-8 flex flex-col items-center justify-center text-center min-h-[260px] space-y-3">
                  <Loader2 className="w-7 h-7 animate-spin text-[#9A5B25]" />
                  <p className="text-sm font-medium text-[#5C4D44]">{t.concierge.loading}</p>
                </div>
              )}

              {!error && !loading && result && mealItem && drinkItem && dessertItem && (
                <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-6 space-y-5">
                  <div className="space-y-1.5 border-b border-[#E4DDD3] pb-4">
                    <h3 className="text-lg font-bold text-[#231914]">{result.pairingTitle}</h3>
                    <p className="text-sm text-[#5C4D44] leading-relaxed">{result.sommelierNote}</p>
                  </div>

                  <div className="space-y-3">
                    {[
                      { label: t.concierge.mealLabel, item: mealItem },
                      { label: t.concierge.drinkLabel, item: drinkItem },
                      { label: t.concierge.dessertLabel, item: dessertItem },
                    ].map(({ label, item }) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-4 py-2 border-b border-[#E4DDD3]/60 last:border-b-0"
                      >
                        <div className="space-y-0.5">
                          <div className="text-xs text-[#9A5B25] font-medium">{label}</div>
                          <div className="text-sm font-semibold text-[#231914]">
                            {lang === 'ar' ? item.nameAr : item.nameEn}
                          </div>
                        </div>
                        <div className="text-sm font-semibold text-[#231914] tabular-nums shrink-0">
                          {item.price} {t.currency}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-4">
                    <div className="text-base font-bold text-[#231914] tabular-nums">
                      {comboTotal} <span className="text-xs font-normal text-[#5C4D44]">{t.currency}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCombo}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] transition-colors cursor-pointer"
                    >
                      {comboAdded && <Check className="w-4 h-4" />}
                      <span>{comboAdded ? t.concierge.addedCombo : t.concierge.addCombo}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
