import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Loader2, Users } from 'lucide-react';
import { collection, doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { GENERATED_IMAGES, SEATING_ZONES, TIME_SLOTS, type SeatingZone } from '../data/catalog';
import { TRANSLATIONS, type Language } from '../i18n';
import { useFirebase } from '../context/FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { buildSlotKey, clampString, VALIDATION_LIMITS } from '../lib/validation';

interface ReservationSectionProps {
  lang: Language;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMaxDateIso(): string {
  const max = new Date();
  max.setDate(max.getDate() + 14);
  const y = max.getFullYear();
  const m = String(max.getMonth() + 1).padStart(2, '0');
  const d = String(max.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ReservationSection({ lang }: ReservationSectionProps) {
  const t = TRANSLATIONS[lang];
  const { user, signInWithGoogle } = useFirebase();

  const [date, setDate] = useState(getTodayIso);
  const [partySize, setPartySize] = useState(2);
  const [zone, setZone] = useState<SeatingZone['id']>('patio');
  const [timeSlot, setTimeSlot] = useState<string>(TIME_SLOTS[3]);
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [slotCounts, setSlotCounts] = useState<Record<string, number>>({});
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  useEffect(() => {
    if (user?.displayName && !guestName) {
      setGuestName(user.displayName);
    }
  }, [user, guestName]);

  useEffect(() => {
    let active = true;
    const loadAvailability = async () => {
      if (!VALIDATION_LIMITS.DATE_REGEX.test(date)) return;
      setLoadingSlots(true);
      try {
        const results = await Promise.all(
          TIME_SLOTS.map(async (slot) => {
            const key = buildSlotKey(date, slot, zone);
            const path = `slot_availability/${key}`;
            try {
              const snap = await getDoc(doc(db, 'slot_availability', key));
              const count = snap.exists() ? Number(snap.data().bookedCount || 0) : 0;
              return [slot, count] as const;
            } catch (err) {
              handleFirestoreError(err, OperationType.GET, path);
            }
          })
        );
        if (active) {
          setSlotCounts(Object.fromEntries(results));
        }
      } catch (err) {
        console.error('Availability lookup error:', err);
      } finally {
        if (active) setLoadingSlots(false);
      }
    };
    loadAvailability();
    return () => {
      active = false;
    };
  }, [date, zone, confirmedRef]);

  const selectedZone = SEATING_ZONES.find((z) => z.id === zone)!;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = clampString(guestName, VALIDATION_LIMITS.NAME_MAX);
    const cleanPhone = clampString(phone, VALIDATION_LIMITS.PHONE_MAX);
    const cleanNotes = clampString(notes, VALIDATION_LIMITS.NOTES_MAX);

    if (cleanName.length < VALIDATION_LIMITS.GUEST_NAME_MIN) {
      setFormError(lang === 'ar' ? 'يرجى إدخال الاسم الكامل (حرفان على الأقل).' : 'Please enter your full name.');
      return;
    }
    if (!VALIDATION_LIMITS.PHONE_REGEX.test(cleanPhone)) {
      setFormError(lang === 'ar' ? 'يرجى إدخال رقم هاتف صحيح.' : 'Please enter a valid phone number.');
      return;
    }

    setSubmitting(true);
    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await signInWithGoogle(lang);
      }
      if (!activeUser) {
        setSubmitting(false);
        return;
      }

      const slotKey = buildSlotKey(date, timeSlot, zone);
      const slotRef = doc(db, 'slot_availability', slotKey);
      const reservationRef = doc(collection(db, 'reservations'));

      try {
        await runTransaction(db, async (transaction) => {
          const slotSnap = await transaction.get(slotRef);
          const currentBooked = slotSnap.exists() ? Number(slotSnap.data().bookedCount || 0) : 0;
          if (currentBooked >= selectedZone.capacityTables) {
            throw new Error(lang === 'ar' ? 'هذا الموعد اكتمل للتو، يرجى اختيار موعد آخر.' : 'This time slot is full. Please choose another.');
          }

          if (slotSnap.exists()) {
            transaction.update(slotRef, {
              bookedCount: currentBooked + 1,
              updatedAt: serverTimestamp(),
            });
          } else {
            transaction.set(slotRef, {
              slotKey,
              date,
              timeSlot,
              zone,
              bookedCount: 1,
              maxCapacity: selectedZone.capacityTables,
              updatedAt: serverTimestamp(),
            });
          }

          transaction.set(reservationRef, {
            userId: activeUser.uid,
            guestName: cleanName,
            phone: cleanPhone,
            date,
            timeSlot,
            zone,
            slotKey,
            partySize,
            notes: cleanNotes,
            status: 'confirmed',
            createdAt: serverTimestamp(),
          });
        });

        setConfirmedRef(reservationRef.id.slice(0, 8).toUpperCase());
        setNotes('');
      } catch (err) {
        if (err instanceof Error && (err.message.includes('full') || err.message.includes('اكتمل'))) {
          setFormError(err.message);
          return;
        }
        handleFirestoreError(err, OperationType.WRITE, `reservations/${reservationRef.id}`);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.toast.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reserve" className="py-14 lg:py-20 border-b border-[#E4DDD3]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-[#9A5B25]">{t.reservation.kicker}</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#231914] text-balance">
            {t.reservation.title}
          </h2>
          <p className="text-sm text-[#5C4D44] leading-relaxed">{t.reservation.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Zone Selector + Interior Preview */}
          <div className="lg:col-span-6 space-y-5">
            <div className="aspect-[4/3] w-full rounded-xl overflow-hidden border border-[#E4DDD3] bg-[#EAE3D8]">
              <img
                src={selectedZone.imageUrl ?? GENERATED_IMAGES.patio}
                alt={lang === 'ar' ? selectedZone.nameAr : selectedZone.nameEn}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#231914]">{t.reservation.zoneLabel}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SEATING_ZONES.map((z) => {
                  const active = z.id === zone;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => setZone(z.id)}
                      className={`text-start p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                        active
                          ? 'border-[#9A5B25] bg-[#9A5B25]/8'
                          : 'border-[#E4DDD3] bg-[#FFFFFF] hover:border-[#231914]/30'
                      }`}
                    >
                      <div className="text-sm font-bold text-[#231914]">
                        {lang === 'ar' ? z.nameAr : z.nameEn}
                      </div>
                      <div className="text-xs text-[#5C4D44]">
                        {lang === 'ar' ? z.atmosphereAr : z.atmosphereEn}
                      </div>
                      <p className="text-xs text-[#5C4D44]/85 leading-relaxed">
                        {lang === 'ar' ? z.descAr : z.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Booking Form */}
          <div className="lg:col-span-6 bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-6 sm:p-8">
            {confirmedRef ? (
              <div className="py-8 text-center space-y-5">
                <div className="w-14 h-14 mx-auto rounded-full bg-[#4A644B]/15 text-[#4A644B] flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xl font-bold text-[#231914]">{t.reservation.successTitle}</h3>
                  <p className="text-sm text-[#5C4D44]">
                    {lang === 'ar' ? selectedZone.nameAr : selectedZone.nameEn} · {date} ·{' '}
                    <span className="tabular-nums font-mono">{timeSlot}</span>
                  </p>
                </div>
                <div className="inline-block px-5 py-3 rounded-lg bg-[#F2EDE6] border border-[#E4DDD3]">
                  <div className="text-xs text-[#5C4D44]">{t.reservation.successRef}</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#231914]">
                    #{confirmedRef}
                  </div>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => setConfirmedRef(null)}
                    className="px-5 py-2.5 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] transition-colors cursor-pointer"
                  >
                    {t.reservation.bookAnother}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-[#231914]">
                      <Calendar className="w-3.5 h-3.5 text-[#9A5B25]" />
                      <span>{t.reservation.dateLabel}</span>
                    </label>
                    <input
                      type="date"
                      required
                      min={getTodayIso()}
                      max={getMaxDateIso()}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#231914] tabular-nums focus:outline-none focus:border-[#9A5B25]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-[#231914]">
                      <Users className="w-3.5 h-3.5 text-[#9A5B25]" />
                      <span>{t.reservation.partyLabel}</span>
                    </label>
                    <select
                      value={partySize}
                      onChange={(e) => setPartySize(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#231914] tabular-nums focus:outline-none focus:border-[#9A5B25]"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 10].map((num) => (
                        <option key={num} value={num}>
                          {num} {t.reservation.guestsUnit}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Time Slots */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#231914]">{t.reservation.timeLabel}</span>
                    {loadingSlots && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9A5B25]" />}
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {TIME_SLOTS.map((slot) => {
                      const booked = slotCounts[slot] ?? 0;
                      const remaining = Math.max(0, selectedZone.capacityTables - booked);
                      const isFull = remaining === 0;
                      const active = timeSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isFull}
                          onClick={() => setTimeSlot(slot)}
                          className={`py-2.5 px-2 rounded-lg border text-center transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            active
                              ? 'bg-[#231914] text-white border-[#231914]'
                              : 'bg-[#FAF8F5] text-[#231914] border-[#E4DDD3] hover:border-[#9A5B25]'
                          }`}
                        >
                          <div className="text-sm font-semibold font-mono tabular-nums">{slot}</div>
                          <div
                            className={`text-[11px] tabular-nums ${
                              active ? 'text-white/80' : 'text-[#5C4D44]'
                            }`}
                          >
                            {isFull ? t.reservation.slotFull : `${remaining} ${t.reservation.tablesLeft}`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#231914]">
                      {t.reservation.nameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={VALIDATION_LIMITS.NAME_MAX}
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder={t.reservation.namePlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#231914] focus:outline-none focus:border-[#9A5B25]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#231914]">
                      {t.reservation.phoneLabel}
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={VALIDATION_LIMITS.PHONE_MAX}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t.reservation.phonePlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#231914] tabular-nums focus:outline-none focus:border-[#9A5B25]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#231914]">
                    {t.reservation.notesLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={VALIDATION_LIMITS.NOTES_MAX}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t.reservation.notesPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#231914] focus:outline-none focus:border-[#9A5B25]"
                  />
                </div>

                {formError && (
                  <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                    {formError}
                  </p>
                )}

                <div className="space-y-2 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 px-6 rounded-lg bg-[#9A5B25] text-white text-sm font-semibold hover:bg-[#7F481A] disabled:opacity-50 transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{submitting ? t.reservation.submitting : t.reservation.submit}</span>
                  </button>
                  {!user && (
                    <p className="text-xs text-center text-[#5C4D44]">{t.reservation.signInHint}</p>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
