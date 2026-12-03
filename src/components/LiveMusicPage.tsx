import { useEffect, useState } from 'react';
import { Calendar, Loader2, Mic2, Music2, Trash2 } from 'lucide-react';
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

export function LiveMusicPage({ lang, onNavigate }: LiveMusicPageProps) {
  const t = TRANSLATIONS[lang];
  const { user, authReady, signInWithGoogle } = useFirebase();

  const [songTitle, setSongTitle] = useState('');
  const [artistName, setArtistName] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [dedication, setDedication] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mySongs, setMySongs] = useState<SongRequestDoc[]>([]);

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

  const handleSubmitSong = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanSong = clampString(songTitle, 120);
    const cleanArtist = clampString(artistName, 80);
    const cleanTable = clampString(tableNumber, VALIDATION_LIMITS.TABLE_NUM_MAX);
    const cleanDedication = clampString(dedication, 160);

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

        {/* Schedule + Song Request Board */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4 border-t border-[#E4DDD3]">
          {/* Weekly Schedule */}
          <div className="lg:col-span-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-5 h-5 text-[#9A5B25]" />
              <h2 className="font-display text-2xl font-bold text-[#231914]">
                {t.music.scheduleTitle}
              </h2>
            </div>

            <div className="space-y-3">
              {LIVE_MUSIC_SCHEDULE.map((show) => (
                <div
                  key={show.id}
                  className={`p-5 rounded-xl border space-y-1.5 ${
                    show.isTonight
                      ? 'bg-[#231914] text-[#FAF8F5] border-[#231914]'
                      : 'bg-[#FFFFFF] text-[#231914] border-[#E4DDD3]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className={show.isTonight ? 'text-[#D89B62] font-semibold' : 'text-[#9A5B25] font-semibold'}>
                      {lang === 'ar' ? show.dayAr : show.dayEn} · <span className="font-mono tabular-nums">{show.time}</span>
                    </span>
                    {show.isTonight && (
                      <span className="text-xs font-semibold text-[#D89B62]">
                        {t.music.tonightBadge}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold">
                    {lang === 'ar' ? show.artistAr : show.artistEn}
                  </h3>
                  <p className={`text-xs ${show.isTonight ? 'text-[#E4DDD3]/80' : 'text-[#5C4D44]'}`}>
                    {lang === 'ar' ? show.genreAr : show.genreEn}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Song Request Form & Queue */}
          <div className="lg:col-span-6 space-y-6">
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

              <form onSubmit={handleSubmitSong} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                          {s.songTitle} · <span className="font-normal text-[#5C4D44]">{s.artistName}</span>
                        </div>
                        <div className="text-xs text-[#5C4D44]">
                          {t.activity.statuses[s.status] || s.status}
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
