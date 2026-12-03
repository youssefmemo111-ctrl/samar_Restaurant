import { useState } from 'react';
import { Bell, Check, Flame, Loader2, Plus } from 'lucide-react';
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { GENERATED_IMAGES, SHISHA_BUILDER, SHISHA_SIGNATURES } from '../data/catalog';
import { TRANSLATIONS, type Language, type PageRoute } from '../i18n';
import { useCart } from '../context/CartContext';
import { useFirebase } from '../context/FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { clampString, VALIDATION_LIMITS } from '../lib/validation';

interface ShishaPageProps {
  lang: Language;
  onNavigate: (page: PageRoute) => void;
}

export function ShishaPage({ lang, onNavigate }: ShishaPageProps) {
  const t = TRANSLATIONS[lang];
  const { addItem, showToast } = useCart();
  const { user, signInWithGoogle } = useFirebase();

  const [selectedFlavors, setSelectedFlavors] = useState<string[]>(['double-apple', 'mint']);
  const [baseId, setBaseId] = useState<string>(SHISHA_BUILDER.bases[1].id);
  const [bowlId, setBowlId] = useState<string>(SHISHA_BUILDER.bowls[1].id);

  const [tableNum, setTableNum] = useState('');
  const [serviceType, setServiceType] = useState<string>(t.shisha.serviceOptions[0].id);
  const [sendingService, setSendingService] = useState(false);
  const [serviceSent, setServiceSent] = useState(false);
  const [serviceError, setServiceError] = useState<string | null>(null);

  const toggleFlavor = (id: string) => {
    setSelectedFlavors((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const baseObj = SHISHA_BUILDER.bases.find((b) => b.id === baseId)!;
  const bowlObj = SHISHA_BUILDER.bowls.find((b) => b.id === bowlId)!;
  const customPrice = SHISHA_BUILDER.basePrice + baseObj.priceDelta + bowlObj.priceDelta;

  const handleAddSignature = (sig: (typeof SHISHA_SIGNATURES)[number]) => {
    addItem({
      sourceId: sig.id,
      nameAr: sig.nameAr,
      nameEn: sig.nameEn,
      summaryAr: sig.intensityAr,
      summaryEn: sig.intensityEn,
      unitPrice: sig.price,
      quantity: 1,
      imageUrl: GENERATED_IMAGES.shisha,
    });
    showToast(t.toast.addedToCart);
  };

  const handleAddCustomShisha = () => {
    const flavorObjs = SHISHA_BUILDER.flavors.filter((f) => selectedFlavors.includes(f.id));
    const mixAr = flavorObjs.map((f) => f.nameAr).join(' + ');
    const mixEn = flavorObjs.map((f) => f.nameEn).join(' + ');

    addItem({
      sourceId: `custom-shisha-${selectedFlavors.join('-')}`,
      nameAr: `شيشة مخصصة (${mixAr})`,
      nameEn: `Custom Shisha (${mixEn})`,
      summaryAr: `${baseObj.nameAr} · ${bowlObj.nameAr}`,
      summaryEn: `${baseObj.nameEn} · ${bowlObj.nameEn}`,
      unitPrice: customPrice,
      quantity: 1,
      imageUrl: GENERATED_IMAGES.shisha,
    });
    showToast(t.toast.addedToCart);
  };

  const handleServiceRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setServiceError(null);
    setServiceSent(false);

    const cleanTable = clampString(tableNum, VALIDATION_LIMITS.TABLE_NUM_MAX);
    if (!cleanTable) {
      setServiceError(lang === 'ar' ? 'يرجى إدخال رقم الطاولة.' : 'Please enter your table number.');
      return;
    }

    setSendingService(true);
    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await signInWithGoogle(lang);
      }
      if (!activeUser) {
        setSendingService(false);
        return;
      }

      const selectedOpt = t.shisha.serviceOptions.find((o) => o.id === serviceType)!;
      const bookingRef = doc(collection(db, 'lounge_bookings'));
      const today = new Date();
      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

      try {
        await setDoc(bookingRef, {
          userId: activeUser.uid,
          bookingType: 'shisha_service',
          itemLabel: clampString(selectedOpt.label, 120),
          date: dateStr,
          timeSlot: `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`,
          durationHours: 1,
          tableNumber: cleanTable,
          price: 0,
          status: 'active',
          createdAt: serverTimestamp(),
        });
        setServiceSent(true);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `lounge_bookings/${bookingRef.id}`);
      }
    } catch (err) {
      setServiceError(err instanceof Error ? err.message : t.toast.errorGeneric);
    } finally {
      setSendingService(false);
    }
  };

  return (
    <div className="py-10 lg:py-14">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-12">
        {/* Page Hero Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-5">
            <p className="text-xs font-semibold text-[#9A5B25]">{t.shisha.kicker}</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#231914] text-balance">
              {t.shisha.title}
            </h1>
            <p className="text-sm sm:text-base text-[#5C4D44] leading-relaxed">
              {t.shisha.subtitle}
            </p>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('reserve')}
                className="px-5 py-2.5 rounded-lg border border-[#231914]/25 bg-[#F2EDE6] text-xs font-semibold text-[#231914] hover:border-[#231914] transition-colors cursor-pointer"
              >
                {t.hero.secondaryCta}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="aspect-[16/9] w-full rounded-xl overflow-hidden border border-[#E4DDD3] bg-[#231914]">
              <img
                src={GENERATED_IMAGES.shisha}
                alt={t.shisha.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Signature Blends */}
        <div className="space-y-6 pt-4 border-t border-[#E4DDD3]">
          <h2 className="font-display text-2xl font-bold text-[#231914]">
            {t.shisha.signaturesTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SHISHA_SIGNATURES.map((sig) => (
              <article
                key={sig.id}
                className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#9A5B25]">
                    {lang === 'ar' ? sig.intensityAr : sig.intensityEn}
                  </div>
                  <h3 className="text-lg font-bold text-[#231914]">
                    {lang === 'ar' ? sig.nameAr : sig.nameEn}
                  </h3>
                  <p className="text-sm text-[#5C4D44] leading-relaxed">
                    {lang === 'ar' ? sig.descAr : sig.descEn}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E4DDD3]/70 flex items-center justify-between">
                  <span className="text-base font-bold text-[#231914] tabular-nums">
                    {sig.price} <span className="text-xs font-normal text-[#5C4D44]">{t.currency}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAddSignature(sig)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.shisha.addSignature}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Custom 3-Flavor Mixer + Live Charcoal Service */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4 border-t border-[#E4DDD3]">
          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-6 space-y-6">
            <div className="flex items-center gap-2.5">
              <Flame className="w-5 h-5 text-[#9A5B25]" />
              <h2 className="font-display text-xl font-bold text-[#231914]">
                {t.shisha.builderTitle}
              </h2>
            </div>

            {/* 1. Flavors (1 to 3) */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#5C4D44]">{t.shisha.flavorsLabel}</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {SHISHA_BUILDER.flavors.map((flav) => {
                  const active = selectedFlavors.includes(flav.id);
                  return (
                    <button
                      key={flav.id}
                      type="button"
                      onClick={() => toggleFlavor(flav.id)}
                      className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#231914] text-white border-[#231914]'
                          : 'bg-[#FAF8F5] text-[#5C4D44] border-[#E4DDD3] hover:border-[#9A5B25]'
                      }`}
                    >
                      {lang === 'ar' ? flav.nameAr : flav.nameEn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Cooling Base */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#5C4D44]">{t.shisha.baseLabel}</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {SHISHA_BUILDER.bases.map((base) => {
                  const active = baseId === base.id;
                  return (
                    <button
                      key={base.id}
                      type="button"
                      onClick={() => setBaseId(base.id)}
                      className={`text-start p-3 rounded-lg border text-xs transition-colors cursor-pointer space-y-1 ${
                        active
                          ? 'border-[#9A5B25] bg-[#9A5B25]/10 text-[#231914]'
                          : 'border-[#E4DDD3] bg-[#FAF8F5] text-[#5C4D44]'
                      }`}
                    >
                      <div className="font-semibold">{lang === 'ar' ? base.nameAr : base.nameEn}</div>
                      <div className="tabular-nums opacity-80">
                        {base.priceDelta > 0 ? `+${base.priceDelta} ${t.currency}` : '—'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Bowl & Hose */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#5C4D44]">{t.shisha.bowlLabel}</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {SHISHA_BUILDER.bowls.map((bowl) => {
                  const active = bowlId === bowl.id;
                  return (
                    <button
                      key={bowl.id}
                      type="button"
                      onClick={() => setBowlId(bowl.id)}
                      className={`text-start p-3 rounded-lg border text-xs transition-colors cursor-pointer space-y-1 ${
                        active
                          ? 'border-[#9A5B25] bg-[#9A5B25]/10 text-[#231914]'
                          : 'border-[#E4DDD3] bg-[#FAF8F5] text-[#5C4D44]'
                      }`}
                    >
                      <div className="font-semibold">{lang === 'ar' ? bowl.nameAr : bowl.nameEn}</div>
                      <div className="tabular-nums opacity-80">
                        {bowl.priceDelta > 0 ? `+${bowl.priceDelta} ${t.currency}` : '—'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[#E4DDD3] flex items-center justify-between gap-4">
              <div className="text-xl font-bold text-[#231914] tabular-nums">
                {customPrice} <span className="text-xs font-normal text-[#5C4D44]">{t.currency}</span>
              </div>
              <button
                type="button"
                onClick={handleAddCustomShisha}
                className="px-5 py-2.5 rounded-lg bg-[#9A5B25] text-white text-xs font-semibold hover:bg-[#7F481A] transition-colors cursor-pointer"
              >
                {t.shisha.addCustomShisha}
              </button>
            </div>
          </div>

          {/* Live Charcoal & Table Service Bell */}
          <div className="lg:col-span-5 bg-[#231914] text-[#FAF8F5] rounded-xl p-6 space-y-5">
            <div className="flex items-start gap-3">
              <Bell className="w-5 h-5 text-[#D89B62] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-lg font-bold">{t.shisha.serviceTitle}</h3>
                <p className="text-xs text-[#E4DDD3]/80 leading-relaxed">{t.shisha.serviceDesc}</p>
              </div>
            </div>

            <form onSubmit={handleServiceRequest} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#E4DDD3]">
                  {t.shisha.tableInput}
                </label>
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.TABLE_NUM_MAX}
                  value={tableNum}
                  onChange={(e) => setTableNum(e.target.value)}
                  placeholder="T-12"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white/10 border border-white/20 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#D89B62]"
                />
              </div>

              <div className="space-y-2">
                {t.shisha.serviceOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setServiceType(opt.id)}
                    className={`w-full text-start px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      serviceType === opt.id
                        ? 'border-[#D89B62] bg-[#D89B62]/20 text-white'
                        : 'border-white/15 bg-white/5 text-[#E4DDD3]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {serviceError && <p className="text-xs text-red-300">{serviceError}</p>}

              {serviceSent && (
                <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-950/50 border border-emerald-700/50 rounded-lg px-3 py-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{t.shisha.serviceSent}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={sendingService}
                className="w-full py-2.5 px-4 rounded-lg bg-[#9A5B25] text-white text-xs font-semibold hover:bg-[#B4692B] disabled:opacity-50 transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                {sendingService && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.shisha.sendServiceBtn}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
