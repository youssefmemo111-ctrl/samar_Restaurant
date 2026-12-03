import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Coffee, History, Loader2, Printer, SlidersHorizontal } from 'lucide-react';
import {
  collection,
  limit,
  onSnapshot,
  query,
  type Timestamp,
  where,
} from 'firebase/firestore';
import { COFFEE_STUDIO_OPTIONS, GENERATED_IMAGES } from '../data/catalog';
import { TRANSLATIONS, type Language } from '../i18n';
import { useCart } from '../context/CartContext';
import { useFirebase } from '../context/FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  calculateCoffeeMetrics,
  generateCoffeeRecommendations,
  type OrderHistoryRecord,
  type RecommendedCoffeeRecipe,
} from '../lib/coffeeRecommender';
import { downloadCoffeeRecipePdf } from '../lib/recipePdf';
import { clampString } from '../lib/validation';

interface CoffeeStudioProps {
  lang: Language;
}

function getOrderMs(ts?: Timestamp | null): number {
  if (ts && typeof ts.toMillis === 'function') {
    return ts.toMillis();
  }
  return Date.now();
}

export function CoffeeStudio({ lang }: CoffeeStudioProps) {
  const t = TRANSLATIONS[lang];
  const { addItem, showToast } = useCart();
  const { user, authReady, signInWithGoogle } = useFirebase();

  const builderRef = useRef<HTMLDivElement | null>(null);

  const [step, setStep] = useState(0);
  const [baseId, setBaseId] = useState<string>(COFFEE_STUDIO_OPTIONS.bases[0].id);
  const [originId, setOriginId] = useState<string>(COFFEE_STUDIO_OPTIONS.origins[0].id);
  const [milkId, setMilkId] = useState<string>(COFFEE_STUDIO_OPTIONS.milks[2].id);
  const [tempId, setTempId] = useState<string>(COFFEE_STUDIO_OPTIONS.temps[1].id);
  const [sizeId, setSizeId] = useState<string>(COFFEE_STUDIO_OPTIONS.sizes[1].id);
  const [flavorId, setFlavorId] = useState<string>(COFFEE_STUDIO_OPTIONS.flavors[1].id);
  const [sweetId, setSweetId] = useState<string>(COFFEE_STUDIO_OPTIONS.sweetness[1].id);
  const [customLabel, setCustomLabel] = useState('');

  const [orders, setOrders] = useState<OrderHistoryRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [printingPdf, setPrintingPdf] = useState(false);

  useEffect(() => {
    if (!authReady || !user) {
      setOrders([]);
      setLoadingOrders(false);
      return;
    }

    setLoadingOrders(true);
    const ordersQuery = query(
      collection(db, 'orders'),
      where('userId', '==', user.uid),
      limit(50)
    );

    const unsub = onSnapshot(
      ordersQuery,
      (snap) => {
        const docs = snap.docs
          .map((d) => {
            const raw = d.data() as Omit<OrderHistoryRecord, 'id'> & {
              createdAt?: Timestamp | null;
            };
            return {
              id: d.id,
              items: raw.items || [],
              total: raw.total || 0,
              status: raw.status || 'pending',
              createdAt: raw.createdAt,
            };
          })
          .sort((a, b) => getOrderMs(b.createdAt) - getOrderMs(a.createdAt));
        setOrders(docs);
        setLoadingOrders(false);
      },
      (err) => {
        setLoadingOrders(false);
        handleFirestoreError(err, OperationType.LIST, 'orders');
      }
    );

    return unsub;
  }, [authReady, user]);

  const recommendationResult = useMemo(
    () => generateCoffeeRecommendations(orders),
    [orders]
  );

  const base = COFFEE_STUDIO_OPTIONS.bases.find((b) => b.id === baseId)!;
  const origin = COFFEE_STUDIO_OPTIONS.origins.find((o) => o.id === originId)!;
  const milk = COFFEE_STUDIO_OPTIONS.milks.find((m) => m.id === milkId)!;
  const temp = COFFEE_STUDIO_OPTIONS.temps.find((x) => x.id === tempId)!;
  const size = COFFEE_STUDIO_OPTIONS.sizes.find((s) => s.id === sizeId)!;
  const flavor = COFFEE_STUDIO_OPTIONS.flavors.find((f) => f.id === flavorId)!;
  const sweet = COFFEE_STUDIO_OPTIONS.sweetness.find((s) => s.id === sweetId)!;

  const totalPrice = base.price + origin.priceDelta + milk.priceDelta + size.priceDelta + flavor.priceDelta;
  const totalCalories = base.calories + milk.calories + flavor.calories;
  const sweetValue = sweetId === '0' ? 10 : sweetId === '50' ? 55 : 90;

  const NextIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  const PrevIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  const handleAddCustomBrew = () => {
    const cleanCustom = clampString(customLabel, 40);
    const titleAr = cleanCustom || `${base.nameAr} مخصص`;
    const titleEn = cleanCustom || `Custom ${base.nameEn}`;
    const summaryAr = `${origin.nameAr} · ${milk.nameAr} · ${temp.nameAr} · ${size.nameAr} · ${flavor.nameAr} · ${sweet.nameAr}`;
    const summaryEn = `${origin.nameEn} · ${milk.nameEn} · ${temp.nameEn} · ${size.nameEn} · ${flavor.nameEn} · ${sweet.nameEn}`;

    addItem({
      sourceId: `custom-brew-${base.id}`,
      nameAr: titleAr,
      nameEn: titleEn,
      summaryAr,
      summaryEn,
      unitPrice: totalPrice,
      quantity: 1,
      imageUrl: GENERATED_IMAGES.latte,
    });
    showToast(t.toast.addedToCart);
  };

  const handleApplyRecipe = (rec: RecommendedCoffeeRecipe) => {
    setBaseId(rec.config.baseId);
    setOriginId(rec.config.originId);
    setMilkId(rec.config.milkId);
    setTempId(rec.config.tempId);
    setSizeId(rec.config.sizeId);
    setFlavorId(rec.config.flavorId);
    setSweetId(rec.config.sweetId);
    setCustomLabel(lang === 'ar' ? rec.titleAr : rec.titleEn);
    setStep(4);
    showToast(t.studio.recLoadedToast);
    builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleAddRecommendedToBag = (rec: RecommendedCoffeeRecipe) => {
    const metrics = calculateCoffeeMetrics(rec.config);
    const tempOpt =
      COFFEE_STUDIO_OPTIONS.temps.find((x) => x.id === rec.config.tempId) ??
      COFFEE_STUDIO_OPTIONS.temps[0];
    const sweetOpt =
      COFFEE_STUDIO_OPTIONS.sweetness.find((x) => x.id === rec.config.sweetId) ??
      COFFEE_STUDIO_OPTIONS.sweetness[0];

    const summaryAr = `${metrics.origin.nameAr} · ${metrics.milk.nameAr} · ${tempOpt.nameAr} · ${metrics.size.nameAr} · ${metrics.flavor.nameAr} · ${sweetOpt.nameAr}`;
    const summaryEn = `${metrics.origin.nameEn} · ${metrics.milk.nameEn} · ${tempOpt.nameEn} · ${metrics.size.nameEn} · ${metrics.flavor.nameEn} · ${sweetOpt.nameEn}`;

    addItem({
      sourceId: `custom-brew-${rec.config.baseId}`,
      nameAr: rec.titleAr,
      nameEn: rec.titleEn,
      summaryAr,
      summaryEn,
      unitPrice: metrics.price,
      quantity: 1,
      imageUrl: GENERATED_IMAGES.latte,
    });
    showToast(t.toast.addedToCart);
  };

  const handlePrintRecipe = async () => {
    if (printingPdf) return;
    setPrintingPdf(true);
    try {
      const cleanCustom = clampString(customLabel, 40);
      const drinkTitle =
        cleanCustom || (lang === 'ar' ? `${base.nameAr} مخصص` : `Custom ${base.nameEn}`);
      await downloadCoffeeRecipePdf({
        lang,
        drinkTitle,
        baseName: lang === 'ar' ? base.nameAr : base.nameEn,
        originName: lang === 'ar' ? origin.nameAr : origin.nameEn,
        milkName: lang === 'ar' ? milk.nameAr : milk.nameEn,
        tempName: lang === 'ar' ? temp.nameAr : temp.nameEn,
        sizeName: lang === 'ar' ? size.nameAr : size.nameEn,
        flavorName: lang === 'ar' ? flavor.nameAr : flavor.nameEn,
        sweetName: lang === 'ar' ? sweet.nameAr : sweet.nameEn,
        acidity: base.acidity,
        body: base.body,
        sweetnessPct: sweetValue,
        totalPrice,
        totalCalories,
        currency: t.currency,
        kcalLabel: t.menu.kcal,
        isIced: tempId === 'iced',
      });
      showToast(t.studio.recipeDownloadedToast);
    } finally {
      setPrintingPdf(false);
    }
  };

  return (
    <section id="coffee-studio" className="py-14 lg:py-20 bg-[#F2EDE6]/60 border-b border-[#E4DDD3]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-[#9A5B25]">{t.studio.kicker}</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#231914] text-balance">
            {t.studio.title}
          </h2>
          <p className="text-sm text-[#5C4D44] leading-relaxed">{t.studio.subtitle}</p>
        </div>

        {/* Personalized Firestore Order History Coffee Recommendations */}
        <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4DDD3] pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#9A5B25]">
                <History className="w-4 h-4" />
                <span>
                  {user && recommendationResult.fromHistory
                    ? `${t.studio.recOrdersAnalyzed} ${orders.length} (${recommendationResult.totalItemsAnalyzed})`
                    : t.studio.kicker}
                </span>
              </div>
              <h3 className="font-display text-xl font-bold text-[#231914]">
                {t.studio.recTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#5C4D44]">
                {!user
                  ? t.studio.recSubtitleStarter
                  : recommendationResult.fromHistory
                  ? t.studio.recSubtitleHistory
                  : t.studio.recNoOrdersHint}
              </p>
            </div>

            {!user && (
              <button
                type="button"
                onClick={() => signInWithGoogle(lang)}
                className="px-4 py-2.5 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] transition-colors cursor-pointer shrink-0 self-start sm:self-center"
              >
                {t.studio.recSignInBtn}
              </button>
            )}
          </div>

          {loadingOrders ? (
            <div className="flex items-center gap-2 text-xs text-[#5C4D44] py-4">
              <Loader2 className="w-4 h-4 animate-spin text-[#9A5B25]" />
              <span>{t.concierge.loading}</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {recommendationResult.recipes.map((rec) => {
                const metrics = calculateCoffeeMetrics(rec.config);
                const tempOpt =
                  COFFEE_STUDIO_OPTIONS.temps.find((x) => x.id === rec.config.tempId) ??
                  COFFEE_STUDIO_OPTIONS.temps[0];
                const isLoaded =
                  baseId === rec.config.baseId &&
                  originId === rec.config.originId &&
                  milkId === rec.config.milkId &&
                  tempId === rec.config.tempId &&
                  flavorId === rec.config.flavorId &&
                  sweetId === rec.config.sweetId;

                return (
                  <article
                    key={rec.id}
                    className={`rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                      isLoaded
                        ? 'bg-[#FAF8F5] border-[#9A5B25]'
                        : 'bg-[#FAF8F5] border-[#E4DDD3]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#9A5B25]">
                          {lang === 'ar' ? rec.tagAr : rec.tagEn}
                        </span>
                        <span className="font-mono tabular-nums font-bold text-[#231914]">
                          {rec.price} {t.currency}
                        </span>
                      </div>

                      <h4 className="text-base font-bold text-[#231914]">
                        {lang === 'ar' ? rec.titleAr : rec.titleEn}
                      </h4>

                      <div className="text-xs font-medium text-[#5C4D44]">
                        {lang === 'ar'
                          ? `${metrics.base.nameAr} · ${metrics.origin.nameAr.split('—')[0].trim()} · ${metrics.milk.nameAr} · ${tempOpt.nameAr}`
                          : `${metrics.base.nameEn} · ${metrics.origin.nameEn.split('—')[0].trim()} · ${metrics.milk.nameEn} · ${tempOpt.nameEn}`}
                      </div>

                      <p className="text-xs text-[#5C4D44] leading-relaxed">
                        {lang === 'ar' ? rec.reasonAr : rec.reasonEn}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#E4DDD3] flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleApplyRecipe(rec)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          isLoaded
                            ? 'bg-[#231914] text-white border-[#231914]'
                            : 'bg-[#FFFFFF] text-[#231914] border-[#E4DDD3] hover:border-[#9A5B25]'
                        }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>{t.studio.recApplyBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddRecommendedToBag(rec)}
                        className="px-3 py-2 rounded-lg bg-[#9A5B25] text-white text-xs font-semibold hover:bg-[#7F481A] transition-colors cursor-pointer shrink-0"
                      >
                        {t.studio.recAddBagBtn}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Stepper Bar */}
        <div ref={builderRef} className="flex flex-wrap items-center gap-2">
          {t.studio.steps.map((label, idx) => {
            const active = step === idx;
            const completed = idx < step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStep(idx)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#231914] text-white border-[#231914]'
                    : completed
                    ? 'bg-[#FFFFFF] text-[#9A5B25] border-[#9A5B25]/40'
                    : 'bg-[#FFFFFF] text-[#5C4D44] border-[#E4DDD3] hover:border-[#231914]/30'
                }`}
              >
                <span className="tabular-nums font-mono">{idx + 1}.</span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive Step Controls */}
          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-6 space-y-6">
            {step === 0 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-[#231914]">{t.studio.baseLabel}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {COFFEE_STUDIO_OPTIONS.bases.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setBaseId(opt.id)}
                      className={`text-start p-4 rounded-lg border transition-colors cursor-pointer space-y-1 ${
                        baseId === opt.id
                          ? 'border-[#9A5B25] bg-[#9A5B25]/8'
                          : 'border-[#E4DDD3] bg-[#FAF8F5] hover:border-[#231914]/30'
                      }`}
                    >
                      <div className="text-sm font-semibold text-[#231914]">
                        {lang === 'ar' ? opt.nameAr : opt.nameEn}
                      </div>
                      <div className="text-xs text-[#5C4D44] tabular-nums">
                        {opt.price} {t.currency} · {opt.calories} {t.menu.kcal}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-[#231914]">{t.studio.originLabel}</h3>
                <div className="space-y-3">
                  {COFFEE_STUDIO_OPTIONS.origins.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setOriginId(opt.id)}
                      className={`w-full flex items-center justify-between p-4 rounded-lg border text-start transition-colors cursor-pointer ${
                        originId === opt.id
                          ? 'border-[#9A5B25] bg-[#9A5B25]/8'
                          : 'border-[#E4DDD3] bg-[#FAF8F5] hover:border-[#231914]/30'
                      }`}
                    >
                      <span className="text-sm font-semibold text-[#231914]">
                        {lang === 'ar' ? opt.nameAr : opt.nameEn}
                      </span>
                      <span className="text-xs font-medium text-[#5C4D44] tabular-nums shrink-0">
                        {opt.priceDelta > 0 ? `+${opt.priceDelta} ${t.currency}` : '—'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <h3 className="text-base font-bold text-[#231914]">{t.studio.milkLabel}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {COFFEE_STUDIO_OPTIONS.milks.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMilkId(opt.id)}
                      className={`text-start p-3.5 rounded-lg border transition-colors cursor-pointer space-y-1 ${
                        milkId === opt.id
                          ? 'border-[#9A5B25] bg-[#9A5B25]/8'
                          : 'border-[#E4DDD3] bg-[#FAF8F5] hover:border-[#231914]/30'
                      }`}
                    >
                      <div className="text-sm font-semibold text-[#231914]">
                        {lang === 'ar' ? opt.nameAr : opt.nameEn}
                      </div>
                      <div className="text-xs text-[#5C4D44] tabular-nums">
                        {opt.priceDelta > 0 ? `+${opt.priceDelta} ${t.currency}` : '—'} · {opt.calories} {t.menu.kcal}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E4DDD3]">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#5C4D44]">{t.studio.tempTitle}</div>
                    <div className="flex gap-2">
                      {COFFEE_STUDIO_OPTIONS.temps.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTempId(opt.id)}
                          className={`flex-1 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                            tempId === opt.id
                              ? 'bg-[#231914] text-white border-[#231914]'
                              : 'bg-[#FAF8F5] text-[#5C4D44] border-[#E4DDD3]'
                          }`}
                        >
                          {lang === 'ar' ? opt.nameAr : opt.nameEn}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#5C4D44]">{t.studio.sizeTitle}</div>
                    <div className="flex gap-2">
                      {COFFEE_STUDIO_OPTIONS.sizes.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSizeId(opt.id)}
                          className={`flex-1 py-2 px-2 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                            sizeId === opt.id
                              ? 'bg-[#231914] text-white border-[#231914]'
                              : 'bg-[#FAF8F5] text-[#5C4D44] border-[#E4DDD3]'
                          }`}
                        >
                          {lang === 'ar' ? opt.nameAr.split(' ')[0] : opt.nameEn.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h3 className="text-base font-bold text-[#231914]">{t.studio.flavorLabel}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {COFFEE_STUDIO_OPTIONS.flavors.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFlavorId(opt.id)}
                      className={`text-start p-3.5 rounded-lg border transition-colors cursor-pointer space-y-1 ${
                        flavorId === opt.id
                          ? 'border-[#9A5B25] bg-[#9A5B25]/8'
                          : 'border-[#E4DDD3] bg-[#FAF8F5] hover:border-[#231914]/30'
                      }`}
                    >
                      <div className="text-sm font-semibold text-[#231914]">
                        {lang === 'ar' ? opt.nameAr : opt.nameEn}
                      </div>
                      <div className="text-xs text-[#5C4D44] tabular-nums">
                        {opt.priceDelta > 0 ? `+${opt.priceDelta} ${t.currency}` : '—'}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="space-y-2 pt-2 border-t border-[#E4DDD3]">
                  <div className="text-xs font-semibold text-[#5C4D44]">{t.studio.sweetnessTitle}</div>
                  <div className="grid grid-cols-3 gap-2">
                    {COFFEE_STUDIO_OPTIONS.sweetness.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSweetId(opt.id)}
                        className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                          sweetId === opt.id
                            ? 'bg-[#231914] text-white border-[#231914]'
                            : 'bg-[#FAF8F5] text-[#5C4D44] border-[#E4DDD3]'
                        }`}
                      >
                        {lang === 'ar' ? opt.nameAr : opt.nameEn}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <h3 className="text-base font-bold text-[#231914]">{t.studio.summaryLabel}</h3>
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#5C4D44]">
                    {t.studio.customNameLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder={t.studio.customNamePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#231914] focus:outline-none focus:border-[#9A5B25]"
                  />
                </div>
                <div className="p-4 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#5C4D44] space-y-1.5">
                  <div>{lang === 'ar' ? base.nameAr : base.nameEn}</div>
                  <div>{lang === 'ar' ? origin.nameAr : origin.nameEn}</div>
                  <div>
                    {lang === 'ar'
                      ? `${milk.nameAr} · ${temp.nameAr} · ${size.nameAr}`
                      : `${milk.nameEn} · ${temp.nameEn} · ${size.nameEn}`}
                  </div>
                  <div>
                    {lang === 'ar'
                      ? `${flavor.nameAr} · ${sweet.nameAr}`
                      : `${flavor.nameEn} · ${sweet.nameEn}`}
                  </div>
                </div>
              </div>
            )}

            {/* Stepper Footer Navigation */}
            <div className="flex items-center justify-between pt-4 border-t border-[#E4DDD3]">
              <button
                type="button"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E4DDD3] text-xs font-semibold text-[#231914] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <PrevIcon className="w-3.5 h-3.5" />
                <span>{t.studio.prev}</span>
              </button>

              {step < 4 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(4, s + 1))}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] transition-colors cursor-pointer"
                >
                  <span>{t.studio.next}</span>
                  <NextIcon className="w-3.5 h-3.5" />
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={printingPdf}
                    onClick={handlePrintRecipe}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E4DDD3] bg-[#FAF8F5] text-[#231914] text-xs font-semibold hover:border-[#9A5B25] hover:text-[#9A5B25] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {printingPdf ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Printer className="w-4 h-4" />
                    )}
                    <span>{printingPdf ? t.studio.printingRecipe : t.studio.printRecipeBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddCustomBrew}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9A5B25] text-white text-xs font-semibold hover:bg-[#7F481A] transition-colors cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{t.studio.addCustomCoffee}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Live Tasting Profile & Price Preview Card */}
          <div className="lg:col-span-5 bg-[#231914] text-[#FAF8F5] rounded-xl p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-4">
              <div className="space-y-1">
                <div className="text-xs text-[#E4DDD3]/80">
                  {lang === 'ar' ? origin.nameAr : origin.nameEn}
                </div>
                <h3 className="text-lg font-bold">
                  {customLabel.trim() || (lang === 'ar' ? base.nameAr : base.nameEn)}
                </h3>
              </div>
              <Coffee className="w-6 h-6 text-[#D89B62] shrink-0" />
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1.5">
                <div className="flex justify-between text-[#E4DDD3]">
                  <span>{t.studio.acidity}</span>
                  <span className="tabular-nums">{base.acidity}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#D89B62] transition-all duration-200"
                    style={{ width: `${base.acidity}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[#E4DDD3]">
                  <span>{t.studio.body}</span>
                  <span className="tabular-nums">{base.body}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#D89B62] transition-all duration-200"
                    style={{ width: `${base.body}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[#E4DDD3]">
                  <span>{t.studio.sweetnessBar}</span>
                  <span className="tabular-nums">{sweetValue}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#D89B62] transition-all duration-200"
                    style={{ width: `${sweetValue}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/15 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#E4DDD3]/75 tabular-nums">
                    {totalCalories} {t.menu.kcal} · {lang === 'ar' ? temp.nameAr : temp.nameEn}
                  </div>
                  <div className="text-2xl font-bold tabular-nums mt-0.5">
                    {totalPrice} <span className="text-xs font-normal">{t.currency}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddCustomBrew}
                  className="px-4 py-2.5 rounded-lg bg-[#9A5B25] text-white text-xs font-semibold hover:bg-[#B4692B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.studio.addCustomCoffee}
                </button>
              </div>

              <button
                type="button"
                disabled={printingPdf}
                onClick={handlePrintRecipe}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-white/20 bg-white/5 text-[#FAF8F5] text-xs font-semibold hover:bg-white/10 hover:border-[#D89B62] transition-colors cursor-pointer disabled:opacity-60"
              >
                {printingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#D89B62]" />
                ) : (
                  <Printer className="w-4 h-4 text-[#D89B62]" />
                )}
                <span>{printingPdf ? t.studio.printingRecipe : t.studio.printRecipeBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
