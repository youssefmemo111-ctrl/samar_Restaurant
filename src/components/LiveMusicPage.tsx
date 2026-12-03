import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Disc3,
  ExternalLink,
  Instagram,
  Link2,
  Loader2,
  MessageCircle,
  Mic2,
  Music2,
  Radio,
  Share2,
  Trash2,
  User,
  X,
  Youtube,
} from 'lucide-react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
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
  userId: string;
  guestName: string;
  songTitle: string;
  artistName: string;
  showId?: string;
  tableNumber: string;
  dedication: string;
  status: 'queued' | 'played' | 'cancelled';
  createdAt?: Timestamp | null;
}

type ScheduleFilter = 'all' | 'tarab' | 'jazz' | 'lounge';

const PERFORMER_ADMIN_EMAIL = 'youssefmemo111@gmail.com';

function toMillis(ts?: Timestamp | null): number {
  if (ts && typeof ts.toMillis === 'function') {
    return ts.toMillis();
  }
  return Date.now();
}

export function LiveMusicPage({ lang, onNavigate }: LiveMusicPageProps) {
  const t = TRANSLATIONS[lang];
  const { user, authReady, signInWithGoogle } = useFirebase();

  const [genreFilter, setGenreFilter] = useState<ScheduleFilter>('all');
  const [selectedShowId, setSelectedShowId] = useState<string>(LIVE_MUSIC_SCHEDULE[0].id);
  const [stageScope, setStageScope] = useState<'all' | 'selected'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'queued' | 'played'>('all');

  const [songTitle, setSongTitle] = useState('');
  const [artistName, setArtistName] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [dedication, setDedication] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stageQueue, setStageQueue] = useState<SongRequestDoc[]>([]);
  const [mySongs, setMySongs] = useState<SongRequestDoc[]>([]);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copiedPerformerLink, setCopiedPerformerLink] = useState(false);
  const [copiedQueueText, setCopiedQueueText] = useState(false);
  const [queueShareMode, setQueueShareMode] = useState<'my' | 'stage'>('my');

  const formRef = useRef<HTMLDivElement | null>(null);

  // Sync deep-linked performer profile from hash query (e.g., #/music?performer=thu-nadia)
  useEffect(() => {
    const syncPerformerFromHash = () => {
      const hashQuery = window.location.hash.split('?')[1] || '';
      const params = new URLSearchParams(hashQuery);
      const performerId = params.get('performer');
      if (performerId && LIVE_MUSIC_SCHEDULE.some((s) => s.id === performerId)) {
        setSelectedShowId(performerId);
        window.setTimeout(() => {
          document
            .getElementById(`performer-profile-${performerId}`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
      }
    };

    syncPerformerFromHash();
    window.addEventListener('hashchange', syncPerformerFromHash);
    return () => window.removeEventListener('hashchange', syncPerformerFromHash);
  }, []);

  const selectedShow =
    LIVE_MUSIC_SCHEDULE.find((s) => s.id === selectedShowId) ?? LIVE_MUSIC_SCHEDULE[0];

  const isPerformerAdmin = Boolean(user && user.email === PERFORMER_ADMIN_EMAIL);

  const filteredSchedule = useMemo(() => {
    if (genreFilter === 'all') return LIVE_MUSIC_SCHEDULE;
    return LIVE_MUSIC_SCHEDULE.filter((s) => s.category === genreFilter);
  }, [genreFilter]);

  // Live Stage Queue visible to performers & guests
  useEffect(() => {
    const stageQuery = query(
      collection(db, 'song_requests'),
      where('status', '==', 'queued'),
      limit(50)
    );

    const unsub = onSnapshot(
      stageQuery,
      (snap) => {
        const docs = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SongRequestDoc, 'id'>),
          }))
          .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
        setStageQueue(docs);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'song_requests')
    );

    return unsub;
  }, []);

  // Signed-in guest's own song requests across all statuses
  useEffect(() => {
    if (!authReady || !user) {
      setMySongs([]);
      return;
    }

    const myQuery = query(
      collection(db, 'song_requests'),
      where('userId', '==', user.uid),
      limit(40)
    );

    const unsub = onSnapshot(
      myQuery,
      (snap) => {
        const docs = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SongRequestDoc, 'id'>),
          }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setMySongs(docs);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'song_requests')
    );
    return unsub;
  }, [authReady, user]);

  const visibleStageQueue = useMemo(() => {
    if (stageScope === 'all') return stageQueue;
    return stageQueue.filter((item) => item.showId === selectedShowId);
  }, [stageQueue, stageScope, selectedShowId]);

  const filteredMySongs = useMemo(() => {
    if (statusFilter === 'all') return mySongs;
    return mySongs.filter((item) => item.status === statusFilter);
  }, [mySongs, statusFilter]);

  const queuedCount = useMemo(
    () => mySongs.filter((item) => item.status === 'queued').length,
    [mySongs]
  );

  const getShowLabel = (showId?: string) => {
    const show = LIVE_MUSIC_SCHEDULE.find((s) => s.id === showId);
    if (!show) return null;
    return `${lang === 'ar' ? show.dateLabelAr : show.dateLabelEn} · ${
      lang === 'ar' ? show.artistAr : show.artistEn
    }`;
  };

  const handleSelectShowForRequest = (showId: string) => {
    setSelectedShowId(showId);
    setSubmitSuccess(false);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleScrollToProfile = (showId: string) => {
    setSelectedShowId(showId);
    const el = document.getElementById(`performer-profile-${showId}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
    const cleanDedication = clampString(dedication, 160);
    const cleanShowId = clampString(selectedShow.id, 40);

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
          showId: cleanShowId,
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

  const handleMarkPlayed = async (id: string) => {
    try {
      await updateDoc(doc(db, 'song_requests', id), { status: 'played' });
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
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('reserve')}
                className="px-5 py-2.5 rounded-lg bg-[#9A5B25] text-white text-xs font-semibold hover:bg-[#7F481A] transition-colors cursor-pointer"
              >
                {t.music.bookStageBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setQueueShareMode(mySongs.some((s) => s.status === 'queued') ? 'my' : 'stage');
                  setShareModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E4DDD3] bg-[#FFFFFF] text-[#231914] text-xs font-semibold hover:border-[#9A5B25] hover:text-[#9A5B25] transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{t.music.shareExperienceBtn}</span>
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

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleScrollToProfile(show.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                            show.isTonight
                              ? 'border-white/25 text-[#FAF8F5] hover:border-[#D89B62]'
                              : 'border-[#E4DDD3] text-[#5C4D44] hover:border-[#9A5B25] hover:text-[#231914]'
                          }`}
                        >
                          {t.music.viewProfileBtn}
                        </button>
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
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Interactive Song Request Form, Performer Live Stage Queue & Personal Requests */}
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
                <div className="space-y-1.5">
                  <label
                    htmlFor="song-performer-select"
                    className="block text-xs font-semibold text-[#231914]"
                  >
                    {t.music.performerSelectLabel}
                  </label>
                  <select
                    id="song-performer-select"
                    value={selectedShowId}
                    onChange={(e) => {
                      setSelectedShowId(e.target.value);
                      setSubmitSuccess(false);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#231914] focus:outline-none focus:border-[#9A5B25]"
                  >
                    {LIVE_MUSIC_SCHEDULE.map((show) => (
                      <option key={show.id} value={show.id}>
                        {lang === 'ar' ? show.dateLabelAr : show.dateLabelEn} ·{' '}
                        {lang === 'ar' ? show.artistAr : show.artistEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="song-title-input"
                      className="block text-xs font-semibold text-[#231914]"
                    >
                      {t.music.songLabel}
                    </label>
                    <input
                      id="song-title-input"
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
                    <label
                      htmlFor="song-artist-input"
                      className="block text-xs font-semibold text-[#231914]"
                    >
                      {t.music.artistLabel}
                    </label>
                    <input
                      id="song-artist-input"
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
                    <label
                      htmlFor="song-table-input"
                      className="block text-xs font-semibold text-[#231914]"
                    >
                      {t.music.tableLabel}
                    </label>
                    <input
                      id="song-table-input"
                      type="text"
                      maxLength={VALIDATION_LIMITS.TABLE_NUM_MAX}
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder="4"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#231914] focus:outline-none focus:border-[#9A5B25]"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <label
                      htmlFor="song-dedication-input"
                      className="block text-xs font-semibold text-[#231914]"
                    >
                      {t.music.dedicationLabel}
                    </label>
                    <input
                      id="song-dedication-input"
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

            {/* Live Stage Queue Visible to Performers & Guests */}
            <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-6 space-y-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Radio className="w-4 h-4 text-[#9A5B25]" />
                    <h3 className="text-sm font-bold text-[#231914]">{t.music.stageQueueTitle}</h3>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-[#9A5B25]">
                    {visibleStageQueue.length}
                  </span>
                </div>
                <p className="text-xs text-[#5C4D44]">{t.music.stageQueueDesc}</p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#F2EDE6] rounded-lg border border-[#E4DDD3] w-fit">
                <button
                  type="button"
                  onClick={() => setStageScope('all')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    stageScope === 'all' ? 'bg-[#231914] text-white' : 'text-[#5C4D44]'
                  }`}
                >
                  {t.music.stageFilterAll}
                </button>
                <button
                  type="button"
                  onClick={() => setStageScope('selected')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    stageScope === 'selected' ? 'bg-[#231914] text-white' : 'text-[#5C4D44]'
                  }`}
                >
                  {t.music.stageFilterSelected}
                </button>
              </div>

              {visibleStageQueue.length === 0 ? (
                <p className="text-xs text-[#5C4D44]">{t.music.emptyStageQueue}</p>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5">
                  {visibleStageQueue.map((s, idx) => {
                    const showLabel = getShowLabel(s.showId);
                    const isOwner = Boolean(user && s.userId === user.uid);
                    return (
                      <div
                        key={s.id}
                        className="bg-[#FAF8F5] border border-[#E4DDD3] rounded-lg px-4 py-3 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="text-sm font-bold text-[#231914] truncate">
                            <span className="font-mono text-[#9A5B25]">#{idx + 1}</span>{' '}
                            {s.songTitle} ·{' '}
                            <span className="font-normal text-[#5C4D44]">{s.artistName}</span>
                          </div>
                          {showLabel && (
                            <div className="text-[11px] font-medium text-[#9A5B25] truncate">
                              {showLabel}
                            </div>
                          )}
                          <div className="text-xs text-[#5C4D44]">
                            {t.music.requestedBy} {s.guestName}
                            {s.tableNumber ? ` · ${t.cart.tableNumLabel} ${s.tableNumber}` : ''}
                            {s.dedication ? ` · "${s.dedication}"` : ''}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isPerformerAdmin && (
                            <button
                              type="button"
                              onClick={() => handleMarkPlayed(s.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#4A644B] text-white text-[11px] font-semibold hover:bg-[#3A503B] transition-colors cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{t.music.markPlayed}</span>
                            </button>
                          )}
                          {isOwner && (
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
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Request Status: User's Submitted Song Requests Queue */}
            <div className="bg-[#F2EDE6] border border-[#E4DDD3] rounded-xl p-6 space-y-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Music2 className="w-4 h-4 text-[#9A5B25]" />
                    <h3 className="text-sm font-bold text-[#231914]">
                      {t.music.requestStatusTitle}
                    </h3>
                  </div>
                  {user && (
                    <span className="text-xs font-mono tabular-nums font-semibold text-[#9A5B25]">
                      {queuedCount} / {mySongs.length}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#5C4D44]">{t.music.requestStatusDesc}</p>
              </div>

              {!user ? (
                <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-lg p-4 space-y-3">
                  <p className="text-xs text-[#5C4D44] leading-relaxed">
                    {t.music.signInStatusPrompt}
                  </p>
                  <button
                    type="button"
                    onClick={() => signInWithGoogle(lang)}
                    className="px-4 py-2 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] transition-colors cursor-pointer"
                  >
                    {t.music.signInStatusBtn}
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1 p-1 bg-[#FFFFFF] rounded-lg border border-[#E4DDD3] w-fit">
                    {(
                      [
                        { id: 'all', label: t.music.statusFilterAll },
                        { id: 'queued', label: t.music.statusFilterQueued },
                        { id: 'played', label: t.music.statusFilterPlayed },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStatusFilter(opt.id)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          statusFilter === opt.id
                            ? 'bg-[#231914] text-white'
                            : 'text-[#5C4D44] hover:text-[#231914]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {mySongs.length === 0 ? (
                    <p className="text-xs text-[#5C4D44]">{t.music.noQueue}</p>
                  ) : filteredMySongs.length === 0 ? (
                    <p className="text-xs text-[#5C4D44]">{t.music.noFilteredStatus}</p>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredMySongs.map((s) => {
                        const showLabel = getShowLabel(s.showId);
                        const queuePos =
                          s.status === 'queued'
                            ? stageQueue.findIndex((q) => q.id === s.id) + 1
                            : 0;
                        const statusColor =
                          s.status === 'played'
                            ? 'text-[#4A644B]'
                            : s.status === 'queued'
                            ? 'text-[#9A5B25]'
                            : 'text-[#5C4D44]';

                        return (
                          <div
                            key={s.id}
                            className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-lg px-4 py-3 flex items-start justify-between gap-3"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="text-sm font-bold text-[#231914] truncate">
                                {s.songTitle} ·{' '}
                                <span className="font-normal text-[#5C4D44]">{s.artistName}</span>
                              </div>
                              <div className="text-xs flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className={`font-semibold ${statusColor}`}>
                                  {t.activity.statuses[s.status] || s.status}
                                </span>
                                {queuePos > 0 && (
                                  <span className="font-mono tabular-nums text-[#231914]">
                                    · {t.music.queuePositionLabel} #{queuePos}
                                  </span>
                                )}
                                {s.tableNumber && (
                                  <span className="text-[#5C4D44]">
                                    · {t.cart.tableNumLabel} {s.tableNumber}
                                  </span>
                                )}
                              </div>
                              {showLabel && (
                                <div className="text-[11px] text-[#5C4D44] truncate">
                                  {showLabel}
                                </div>
                              )}
                              {s.dedication && (
                                <div className="text-xs text-[#5C4D44] italic truncate">
                                  "{s.dedication}"
                                </div>
                              )}
                            </div>
                            {s.status === 'queued' && (
                              <button
                                type="button"
                                onClick={() => handleCancelSong(s.id)}
                                aria-label={t.music.cancelSong}
                                className="p-1.5 text-[#5C4D44] hover:text-red-700 cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Detailed Performer Profiles Directory */}
        <section className="pt-10 border-t border-[#E4DDD3] space-y-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9A5B25]">
              <User className="w-4 h-4" />
              <span>{t.music.kicker}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#231914]">
              {t.music.performersTitle}
            </h2>
            <p className="text-sm text-[#5C4D44] leading-relaxed">{t.music.performersDesc}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredSchedule.map((performer) => {
              const isSelected = performer.id === selectedShowId;
              const specialties =
                lang === 'ar' ? performer.specialtiesAr : performer.specialtiesEn;

              return (
                <article
                  key={performer.id}
                  id={`performer-profile-${performer.id}`}
                  className={`rounded-xl border p-6 space-y-5 transition-colors flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#FFFFFF] border-[#9A5B25]'
                      : 'bg-[#FFFFFF] border-[#E4DDD3]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#9A5B25]">
                        {lang === 'ar' ? performer.dateLabelAr : performer.dateLabelEn} ·{' '}
                        <span className="font-mono tabular-nums">{performer.time}</span>
                      </span>
                      {performer.isTonight && (
                        <span className="text-xs font-semibold text-[#4A644B]">
                          {t.music.tonightBadge}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="font-display text-xl font-bold text-[#231914]">
                        {lang === 'ar' ? performer.artistAr : performer.artistEn}
                      </h3>
                      <p className="text-xs font-semibold text-[#5C4D44]">
                        {lang === 'ar' ? performer.genreAr : performer.genreEn} ·{' '}
                        {lang === 'ar' ? performer.instrumentAr : performer.instrumentEn}
                      </p>
                    </div>

                    <div className="flex items-start gap-2 text-xs text-[#5C4D44] bg-[#FAF8F5] border border-[#E4DDD3] rounded-lg px-3.5 py-2.5">
                      <Award className="w-4 h-4 text-[#9A5B25] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-[#231914]">
                          {t.music.experienceLabel}:{' '}
                        </span>
                        <span>
                          {lang === 'ar' ? performer.experienceAr : performer.experienceEn}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm text-[#5C4D44] leading-relaxed">
                      {lang === 'ar' ? performer.extendedBioAr : performer.extendedBioEn}
                    </p>

                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[#231914]">
                        {t.music.specialtiesLabel}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {specialties.map((spec) => (
                          <span
                            key={spec}
                            className="px-2.5 py-1 rounded-md border border-[#E4DDD3] bg-[#FAF8F5] text-xs font-medium text-[#231914]"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-[#231914]">
                        {t.music.repertoireLabel}
                      </div>
                      <p className="text-xs text-[#5C4D44]">
                        {performer.repertoire
                          .map((r) =>
                            `${lang === 'ar' ? r.titleAr : r.titleEn} (${
                              lang === 'ar' ? r.originalArtistAr : r.originalArtistEn
                            })`
                          )
                          .join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#E4DDD3] space-y-4">
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[#231914]">
                        {t.music.socialsLabel}
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {performer.socials.map((soc) => (
                          <a
                            key={soc.platform + soc.handle}
                            href={soc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4DDD3] bg-[#FAF8F5] text-xs font-medium text-[#231914] hover:border-[#9A5B25] hover:text-[#9A5B25] transition-colors"
                          >
                            {soc.platform === 'instagram' && (
                              <Instagram className="w-3.5 h-3.5 text-[#9A5B25]" />
                            )}
                            {soc.platform === 'youtube' && (
                              <Youtube className="w-3.5 h-3.5 text-[#9A5B25]" />
                            )}
                            {soc.platform === 'spotify' && (
                              <Disc3 className="w-3.5 h-3.5 text-[#9A5B25]" />
                            )}
                            <span>{soc.handle}</span>
                            <ExternalLink className="w-3 h-3 opacity-60" />
                          </a>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleSelectShowForRequest(performer.id)}
                        className="flex-1 py-2.5 px-4 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] transition-colors cursor-pointer"
                      >
                        {t.music.requestFromPerformer}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedShowId(performer.id);
                          setCopiedPerformerLink(false);
                          setShareModalOpen(true);
                        }}
                        aria-label={t.music.shareExperienceBtn}
                        className="inline-flex items-center gap-1.5 py-2.5 px-3.5 rounded-lg border border-[#E4DDD3] bg-[#FAF8F5] text-xs font-semibold text-[#231914] hover:border-[#9A5B25] hover:text-[#9A5B25] transition-colors cursor-pointer shrink-0"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>{t.music.shareExperienceBtn}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Share Experience Modal */}
      {shareModalOpen && (() => {
        const baseAppUrl = `${window.location.origin}${window.location.pathname}`;
        const performerShareUrl = `${baseAppUrl}#/music?performer=${encodeURIComponent(selectedShow.id)}`;
        const performerArtistName = lang === 'ar' ? selectedShow.artistAr : selectedShow.artistEn;
        const performerNightLabel = lang === 'ar' ? selectedShow.dateLabelAr : selectedShow.dateLabelEn;

        const myQueued = mySongs.filter((s) => s.status === 'queued');
        const activeQueueList =
          queueShareMode === 'my' && myQueued.length > 0 ? myQueued : stageQueue.slice(0, 5);

        const queueLines = activeQueueList
          .slice(0, 5)
          .map((s, idx) => `${idx + 1}. ${s.songTitle} (${s.artistName})`);

        const shareQueueMessage =
          queueLines.length > 0
            ? lang === 'ar'
              ? `قائمة أغانيّ القادمة في سهرة ${performerArtistName} في سمّار (${performerNightLabel}):\n${queueLines.join('\n')}\n${performerShareUrl}`
              : `My upcoming song queue for ${performerArtistName} at SAMMAR (${performerNightLabel}):\n${queueLines.join('\n')}\n${performerShareUrl}`
            : lang === 'ar'
            ? `أحضر سهرة ${performerArtistName} (${performerNightLabel}) في مسرح سمّار للغناء الحي! ${performerShareUrl}`
            : `Catching ${performerArtistName} (${performerNightLabel}) live at SAMMAR Acoustic Stage! ${performerShareUrl}`;

        const handleCopyText = async (text: string, target: 'performer' | 'queue') => {
          try {
            await navigator.clipboard.writeText(text);
          } catch {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
          }
          if (target === 'performer') {
            setCopiedPerformerLink(true);
            window.setTimeout(() => setCopiedPerformerLink(false), 2000);
          } else {
            setCopiedQueueText(true);
            window.setTimeout(() => setCopiedQueueText(false), 2000);
          }
        };

        const handleNativeShare = async () => {
          if (typeof navigator.share === 'function') {
            try {
              await navigator.share({
                title: `${performerArtistName} · SAMMAR`,
                text: shareQueueMessage,
                url: performerShareUrl,
              });
            } catch {
              // User cancelled native share sheet
            }
          }
        };

        const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareQueueMessage)}`;
        const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareQueueMessage)}`;
        const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
          performerShareUrl
        )}&quote=${encodeURIComponent(shareQueueMessage)}`;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setShareModalOpen(false)}
          >
            <div
              className="w-full max-w-lg bg-[#FAF8F5] border border-[#E4DDD3] rounded-2xl shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E4DDD3] bg-[#FFFFFF]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#231914]">
                    <Share2 className="w-4 h-4 text-[#9A5B25]" />
                    <span>{t.music.shareModalTitle}</span>
                  </div>
                  <p className="text-xs text-[#5C4D44] leading-relaxed">{t.music.shareModalDesc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShareModalOpen(false)}
                  aria-label={t.cart.close}
                  className="p-1.5 rounded-lg text-[#5C4D44] hover:bg-[#F2EDE6] hover:text-[#231914] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                {/* 1. Performer Profile Link */}
                <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E4DDD3] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#231914] flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-[#9A5B25]" />
                      {t.music.sharePerformerSection}
                    </span>
                    <span className="text-[11px] font-semibold text-[#9A5B25]">
                      {performerNightLabel}
                    </span>
                  </div>

                  <div className="text-sm font-bold text-[#231914]">
                    {performerArtistName} ·{' '}
                    <span className="font-normal text-[#5C4D44]">
                      {lang === 'ar' ? selectedShow.genreAr : selectedShow.genreEn}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={performerShareUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-xs font-mono text-[#5C4D44] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopyText(performerShareUrl, 'performer')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] transition-colors shrink-0 cursor-pointer"
                    >
                      {copiedPerformerLink ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{t.music.copiedSuccess}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{t.music.copyPerformerLink}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* 2. Upcoming Queue Social Share */}
                <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E4DDD3] space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#231914] flex items-center gap-1.5">
                      <Music2 className="w-3.5 h-3.5 text-[#9A5B25]" />
                      {t.music.shareQueueSection}
                    </span>

                    {myQueued.length > 0 && (
                      <div className="flex items-center gap-1 p-0.5 rounded-md bg-[#F2EDE6] border border-[#E4DDD3]">
                        <button
                          type="button"
                          onClick={() => setQueueShareMode('my')}
                          className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                            queueShareMode === 'my'
                              ? 'bg-[#231914] text-white'
                              : 'text-[#5C4D44]'
                          }`}
                        >
                          {t.music.shareMyQueueTab} ({myQueued.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setQueueShareMode('stage')}
                          className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                            queueShareMode === 'stage'
                              ? 'bg-[#231914] text-white'
                              : 'text-[#5C4D44]'
                          }`}
                        >
                          {t.music.shareStageQueueTab} ({stageQueue.length})
                        </button>
                      </div>
                    )}
                  </div>

                  {queueLines.length === 0 && (
                    <p className="text-xs text-[#5C4D44]">{t.music.emptyShareQueue}</p>
                  )}

                  <textarea
                    readOnly
                    rows={Math.min(6, Math.max(3, queueLines.length + 2))}
                    value={shareQueueMessage}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-xs text-[#231914] leading-relaxed focus:outline-none resize-none"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#4A644B] text-white text-xs font-semibold hover:bg-[#3A503B] transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{t.music.shareOnWhatsApp}</span>
                    </a>
                    <a
                      href={xHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{t.music.shareOnX}</span>
                    </a>
                    <a
                      href={fbHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E4DDD3] bg-[#FAF8F5] text-[#231914] text-xs font-semibold hover:border-[#9A5B25] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#9A5B25]" />
                      <span>{t.music.shareOnFacebook}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopyText(shareQueueMessage, 'queue')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E4DDD3] bg-[#FFFFFF] text-[#231914] text-xs font-semibold hover:border-[#9A5B25] transition-colors cursor-pointer"
                    >
                      {copiedQueueText ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#4A644B]" />
                          <span className="text-[#4A644B]">{t.music.copiedSuccess}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{t.music.copyQueueText}</span>
                        </>
                      )}
                    </button>
                    {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                      <button
                        type="button"
                        onClick={() => void handleNativeShare()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#9A5B25] text-white text-xs font-semibold hover:bg-[#7F481A] transition-colors cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>{t.music.nativeShareBtn}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
