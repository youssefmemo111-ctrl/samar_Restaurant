import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, CheckCircle2, Loader2, Mic2, Music2, Trash2 } from 'lucide-react';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { GENERATED_IMAGES, LIVE_MUSIC_SCHEDULE } from '../data/catalog';
import { TRANSLATIONS, type Language, type PageRoute } from '../i18n';
import { useFirebase } from '../context/FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { clampString, VALIDATION_LIMITS } from '../lib/validation';

interface LiveMusicPageProps {
  lang: Language;
  onNavigate: (page: PageRoute) => void;
}

interface SongRequestDoc {
  id: string;
  songTitle: string;
  artistName: string;
  tableNumber: string;
  dedication: string;
  status: 'queued' | 'cancelled';
}

type ScheduleFilter = 'all' | 'tarab' | 'jazz' | 'lounge';

export function LiveMusicPage({ lang, onNavigate }: LiveMusicPageProps) {
  const t = TRANSLATIONS[lang];
  const { user, authReady, signInWithGoogle } = useFirebase();

  const [genreFilter, setGenreFilter] = useState<ScheduleFilter>('all');
  const [selectedShowId, setSelectedShowId] = useState<string>(LIVE_MUSIC_SCHEDULE[0].id);

  const [songTitle, setSongTitle] = useState('');
  const [artistName, setArtistName] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [dedication, setDedication] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mySongs, setMySongs] = useState<SongRequestDoc[]>([]);

  const formRef = useRef<HTMLDivElement | null>(null);

  const selectedShow =
    LIVE_MUSIC_SCHEDULE.find((s) => s.id === selectedShowId) ?? LIVE_MUSIC_SCHEDULE[0];

  const filteredSchedule = useMemo(() => {
    if (genreFilter === 'all') return LIVE_MUSIC_SCHEDULE;
    return LIVE_MUSIC_SCHEDULE.filter((s) => s.category === genreFilter);
  }, [genreFilter]);

  useEffect(() => {
    if (!authReady || !user) {
      setMySongs([]);
      return;
    }

    const q = query(
      collection(db, 'song_requests'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setMySongs(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SongRequestDoc, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'song_requests')
    );
    return unsub;
  }, [authReady, user]);

  const handleSelectShowForRequest = (showId: string) => {
    setSelectedShowId(showId);
    setSubmitSuccess(false);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleQuickPickSong = (title: string, originalArtist: string) => {
    setSongTitle(title);
    setArtistName(originalArtist);
    setSubmitSuccess(false);
  };

  const handleSubmitSong = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitSuccess(false);

    const cleanSong = clampString(songTitle, 120);
    const cleanArtist = clampString(artistName, 80);
    const cleanTable = clampString(tableNumber, VALIDATION_LIMITS.TABLE_NUM_MAX);
    const nightTag = lang === 'ar' ? selectedShow.dateLabelAr : selectedShow.dateLabelEn;
    const rawDedication = dedication.trim()
      ? `${nightTag} · ${dedication.trim()}`
      : nightTag;
    const cleanDedication = clampString(rawDedication, 160);

    if (cleanSong.length < 2 || cleanArtist.length < 1) {
      setError(
        lang === 'ar'
          ? 'يرجى كتابة اسم الأغنية واسم المطرب.'
          : 'Please enter both the song title and artist name.'
      );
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

      const reqRef = doc(collection(db, 'song_requests'));
      try {
        await setDoc(reqRef, {
          userId: activeUser.uid,
          guestName: clampString(activeUser.displayName || 'Guest', 80),
          songTitle: cleanSong,
          artistName: cleanArtist,
          tableNumber: cleanTable,
          dedication: cleanDedication,
          status: 'queued',
          createdAt: serverTimestamp(),
        });
        setSongTitle('');
        setArtistName('');
        setDedication('');
        setSubmitSuccess(true);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `song_requests/${reqRef.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.toast.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelSong = async (id: string) => {
    try {
      await updateDoc(doc(db, 'song_requests', id), { status: 'cancelled' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `song_requests/${id}`);
    }
  };

  const filterOptions: Array<{ id: ScheduleFilter; label: string }> = [
    { id: 'all', label: t.music.filterAll },
    { id: 'tarab', label: t.music.filterTarab },
    { id: 'jazz', label: t.music.filterJazz },
    { id: 'lounge', label: t.music.filterLounge },
  ];

  return (
    <div className="py-10 lg:py-14">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-12">
        {/* Stage Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-5">
            <p className="text-xs font-semibold text-[#9A5B25]">{t.music.kicker}</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#231914] text-balance">
              {t.music.title}
            </h1>
            <p className="text-sm sm:text-base text-[#5C4D44] leading-relaxed">
              {t.music.subtitle}
            </p>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('reserve')}
                className="px-5 py-2.5 rounded-lg bg-[#9A5B25] text-white text-xs font-semibold hover:bg-[#7F481A] transition-colors cursor-pointer"
              >
                {t.music.bookStageBtn}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="aspect-[16/9] w-full rounded-xl overflow-hidden border border-[#E4DDD3] bg-[#231914]">
              <img
                src={GENERATED_IMAGES.music}
                alt={t.music.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Upcoming 7-Day Weekly Schedule + Song Request Board */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4 border-t border-[#E4DDD3]">
          {/* Upcoming Weekly Schedule */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-[#9A5B25]" />
                <h2 className="font-display text-2xl font-bold text-[#231914]">
                  {t.music.scheduleTitle}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2EDE6] rounded-lg border border-[#E4DDD3] w-fit">
                {filterOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGenreFilter(opt.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      genreFilter === opt.id
                        ? 'bg-[#231914] text-white'
                        : 'text-[#5C4D44] hover:text-[#231914]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filteredSchedule.map((show) => {
                const isSelected = show.id === selectedShowId;
                return (
                  <article
                    key={show.id}
                    className={`p-5 rounded-xl border transition-colors space-y-3 ${
                      show.isTonight
                        ? 'bg-[#231914] text-[#FAF8F5] border-[#231914]'
                        : isSelected
                        ? 'bg-[#FFFFFF] text-[#231914] border-[#9A5B25]'
                        : 'bg-[#FFFFFF] text-[#231914] border-[#E4DDD3]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-semibold ${
                            show.isTonight ? 'text-[#D89B62]' : 'text-[#9A5B25]'
                          }`}
                        >
                          {lang === 'ar' ? show.dateLabelAr : show.dateLabelEn}
                        </span>
                        <span aria-hidden="true" className="opacity-60">·</span>
                        <span className="font-mono tabular-nums opacity-85">{show.time}</span>
                        <span aria-hidden="true" className="opacity-60">·</span>
                        <span className="opacity-80">
                          {lang === 'ar' ? show.instrumentAr : show.instrumentEn}
                        </span>
                      </div>

                      {show.isTonight && (
                        <span className="text-xs font-semibold text-[#D89B62]">
                          {t.music.tonightBadge}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-lg font-bold">
                        {lang === 'ar' ? show.artistAr : show.artistEn}
                      </h3>
                      <p
                        className={`text-xs font-medium ${
                          show.isTonight ? 'text-[#E4DDD3]/90' : 'text-[#9A5B25]'
                        }`}
                      >
                        {lang === 'ar' ? show.genreAr : show.genreEn}
                      </p>
                      <p
                        className={`text-xs leading-relaxed ${
                          show.isTonight ? 'text-[#E4DDD3]/75' : 'text-[#5C4D44]'
                        }`}
                      >
                        {lang === 'ar' ? show.bioAr : show.bioEn}
                      </p>
                    </div>

                    <div
                      className={`pt-3 border-t flex flex-wrap items-center justify-between gap-3 ${
                        show.isTonight ? 'border-white/15' : 'border-[#E4DDD3]/70'
                      }`}
                    >
                      <div
                        className={`text-xs ${
                          show.isTonight ? 'text-[#E4DDD3]/80' : 'text-[#5C4D44]'
                        }`}
                      >
                        {show.repertoire
                          .map((r) => (lang === 'ar' ? r.titleAr : r.titleEn))
                          .join(' · ')}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSelectShowForRequest(show.id)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          show.isTonight
                            ? 'bg-[#9A5B25] text-white hover:bg-[#B4692B]'
                            : isSelected
                            ? 'bg-[#231914] text-white'
                            : 'bg-[#F2EDE6] text-[#231914] border border-[#E4DDD3] hover:border-[#9A5B25]'
                        }`}
                      >
                        {t.music.requestForShow}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Interactive Song Request Form & Live Queue */}
          <div ref={formRef} className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-6 space-y-5">
              <div className="flex items-start gap-3">
                <Mic2 className="w-5 h-5 text-[#9A5B25] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 className="font-display text-xl font-bold text-[#231914]">
                    {t.music.requestTitle}
                  </h2>
                  <p className="text-xs text-[#5C4D44] leading-relaxed">{t.music.requestDesc}</p>
                </div>
              </div>

              {/* Active Target Night */}
              <div className="p-3.5 rounded-lg bg-[#F2EDE6] border border-[#E4DDD3] space-y-1">
                <div className="text-[11px] font-medium text-[#5C4D44]">
                  {t.music.selectedNightLabel}
                </div>
                <div className="text-xs font-bold text-[#231914]">
                  {lang === 'ar' ? selectedShow.dateLabelAr : selectedShow.dateLabelEn} ·{' '}
                  {lang === 'ar' ? selectedShow.artistAr : selectedShow.artistEn}
                </div>
              </div>

              {/* Quick-Pick Performer Repertoire Chips */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#5C4D44]">
                  {t.music.quickPickLabel}
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedShow.repertoire.map((rep) => {
                    const title = lang === 'ar' ? rep.titleAr : rep.titleEn;
                    const artist = lang === 'ar' ? rep.originalArtistAr : rep.originalArtistEn;
                    const active = songTitle === title;
                    return (
                      <button
                        key={rep.titleEn}
                        type="button"
                        onClick={() => handleQuickPickSong(title, artist)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#231914] text-white border-[#231914]'
                            : 'bg-[#FAF8F5] text-[#231914] border-[#E4DDD3] hover:border-[#9A5B25]'
                        }`}
                      >
                        {title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleSubmitSong} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#231914]">
                      {t.music.songLabel}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={songTitle}
                      onChange={(e) => setSongTitle(e.target.value)}
                      placeholder={t.music.songPlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#231914] focus:outline-none focus:border-[#9A5B25]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#231914]">
                      {t.music.artistLabel}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={artistName}
                      onChange={(e) => setArtistName(e.target.value)}
                      placeholder={t.music.artistPlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#231914] focus:outline-none focus:border-[#9A5B25]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#231914]">
                      {t.music.tableLabel}
                    </label>
                    <input
                      type="text"
                      maxLength={VALIDATION_LIMITS.TABLE_NUM_MAX}
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder="4"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#231914] focus:outline-none focus:border-[#9A5B25]"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="block text-xs font-semibold text-[#231914]">
                      {t.music.dedicationLabel}
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={dedication}
                      onChange={(e) => setDedication(e.target.value)}
                      placeholder={t.music.dedicationPlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#231914] focus:outline-none focus:border-[#9A5B25]"
                    />
                  </div>
                </div>

                {error && <p className="text-xs text-red-700">{error}</p>}

                {submitSuccess && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#4A644B] bg-[#4A644B]/10 border border-[#4A644B]/30 rounded-lg px-3.5 py-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{t.music.requestSuccess}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-5 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] disabled:opacity-50 transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? t.music.submittingRequest : t.music.submitRequest}</span>
                </button>
              </form>
            </div>

            {/* Live User Song Queue */}
            <div className="bg-[#F2EDE6] border border-[#E4DDD3] rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Music2 className="w-4 h-4 text-[#9A5B25]" />
                <h3 className="text-sm font-bold text-[#231914]">{t.music.myQueueTitle}</h3>
              </div>

              {mySongs.length === 0 ? (
                <p className="text-xs text-[#5C4D44]">{t.music.noQueue}</p>
              ) : (
                <div className="space-y-2.5">
                  {mySongs.map((s) => (
                    <div
                      key={s.id}
                      className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-lg px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="text-sm font-bold text-[#231914]">
                          {s.songTitle} ·{' '}
                          <span className="font-normal text-[#5C4D44]">{s.artistName}</span>
                        </div>
                        <div className="text-xs text-[#5C4D44]">
                          {t.activity.statuses[s.status] || s.status}
                          {s.dedication ? ` · ${s.dedication}` : ''}
                          {s.tableNumber ? ` · ${t.cart.tableNumLabel} ${s.tableNumber}` : ''}
                        </div>
                      </div>
                      {s.status === 'queued' && (
                        <button
                          type="button"
                          onClick={() => handleCancelSong(s.id)}
                          aria-label={t.music.cancelSong}
                          className="p-1.5 text-[#5C4D44] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
