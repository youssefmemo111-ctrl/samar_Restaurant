import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Coffee,
  CupSoda,
  Flame,
  Gamepad2,
  Loader2,
  Music,
  RotateCcw,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { GENERATED_IMAGES, LOUNGE_GAME_OPTIONS } from '../data/catalog';
import { TRANSLATIONS, type Language } from '../i18n';
import { useFirebase } from '../context/FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { clampString, VALIDATION_LIMITS } from '../lib/validation';

interface GamesPageProps {
  lang: Language;
}

type CellValue = 'X' | 'O' | null;

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function playTone(freq: number, duration = 0.08) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Audio feedback is optional
  }
}

function checkWinner(board: CellValue[]): CellValue | 'DRAW' | null {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  if (board.every((cell) => cell !== null)) return 'DRAW';
  return null;
}

function chooseBotMove(board: CellValue[]): number {
  const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
  // Win if possible
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = 'O';
    if (checkWinner(copy) === 'O') return idx;
  }
  // Block X win
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = 'X';
    if (checkWinner(copy) === 'X') return idx;
  }
  if (board[4] === null) return 4;
  return empty[Math.floor(Math.random() * empty.length)];
}

const MEMORY_SYMBOLS = [
  { id: 'coffee', Icon: Coffee },
  { id: 'flame', Icon: Flame },
  { id: 'music', Icon: Music },
  { id: 'utensils', Icon: Utensils },
  { id: 'soda', Icon: CupSoda },
  { id: 'sparkles', Icon: Sparkles },
];

interface MemoryCard {
  uid: number;
  symbolId: string;
  flipped: boolean;
  matched: boolean;
}

function createShuffledDeck(): MemoryCard[] {
  const doubled = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS];
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled.map((item, idx) => ({
    uid: idx,
    symbolId: item.id,
    flipped: false,
    matched: false,
  }));
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function GamesPage({ lang }: GamesPageProps) {
  const t = TRANSLATIONS[lang];
  const { user, signInWithGoogle } = useFirebase();

  const [activeGame, setActiveGame] = useState<'xo' | 'memory'>('xo');

  // XO state
  const [xoMode, setXoMode] = useState<'ai' | 'two'>('ai');
  const [board, setBoard] = useState<CellValue[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [scores, setScores] = useState({ X: 0, O: 0, draws: 0 });
  const xoResult = checkWinner(board);

  // Memory state
  const [deck, setDeck] = useState<MemoryCard[]>(() => createShuffledDeck());
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const matchedPairs = deck.filter((c) => c.matched).length / 2;
  const memoryWon = matchedPairs === MEMORY_SYMBOLS.length;

  // Lounge Booth Booking state
  const [selectedBoothId, setSelectedBoothId] = useState<string>(LOUNGE_GAME_OPTIONS[0].id);
  const [bookDate, setBookDate] = useState(getTodayIso);
  const [bookTime, setBookTime] = useState('20:00');
  const [hours, setHours] = useState(1);
  const [tableNum, setTableNum] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingDone, setBookingDone] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Bot turn effect
  useEffect(() => {
    if (xoMode === 'ai' && turn === 'O' && !xoResult) {
      const timer = window.setTimeout(() => {
        const botIdx = chooseBotMove(board);
        if (botIdx !== undefined) {
          const next = [...board];
          next[botIdx] = 'O';
          setBoard(next);
          playTone(390);
          const res = checkWinner(next);
          if (res === 'O') {
            setScores((s) => ({ ...s, O: s.O + 1 }));
            playTone(520, 0.16);
          } else if (res === 'DRAW') {
            setScores((s) => ({ ...s, draws: s.draws + 1 }));
          } else {
            setTurn('X');
          }
        }
      }, 420);
      return () => window.clearTimeout(timer);
    }
  }, [xoMode, turn, board, xoResult]);

  const handleCellClick = (idx: number) => {
    if (board[idx] !== null || xoResult) return;
    if (xoMode === 'ai' && turn === 'O') return;

    const next = [...board];
    next[idx] = turn;
    setBoard(next);
    playTone(turn === 'X' ? 520 : 390);

    const res = checkWinner(next);
    if (res === 'X' || res === 'O') {
      setScores((s) => ({ ...s, [res]: s[res] + 1 }));
      playTone(660, 0.16);
    } else if (res === 'DRAW') {
      setScores((s) => ({ ...s, draws: s.draws + 1 }));
    } else {
      setTurn(turn === 'X' ? 'O' : 'X');
    }
  };

  const resetXo = () => {
    setBoard(Array(9).fill(null));
    setTurn('X');
  };

  const handleMemoryCardClick = (idx: number) => {
    if (locked || deck[idx].flipped || deck[idx].matched) return;

    const updated = deck.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    setDeck(updated);
    playTone(480, 0.06);

    const nextSelected = [...selectedIndices, idx];
    setSelectedIndices(nextSelected);

    if (nextSelected.length === 2) {
      setMoves((m) => m + 1);
      setLocked(true);
      const [firstIdx, secondIdx] = nextSelected;
      if (updated[firstIdx].symbolId === updated[secondIdx].symbolId) {
        window.setTimeout(() => {
          setDeck((prev) =>
            prev.map((c, i) =>
              i === firstIdx || i === secondIdx ? { ...c, matched: true } : c
            )
          );
          setSelectedIndices([]);
          setLocked(false);
          playTone(680, 0.14);
        }, 280);
      } else {
        window.setTimeout(() => {
          setDeck((prev) =>
            prev.map((c, i) =>
              i === firstIdx || i === secondIdx ? { ...c, flipped: false } : c
            )
          );
          setSelectedIndices([]);
          setLocked(false);
        }, 700);
      }
    }
  };

  const resetMemory = () => {
    setDeck(createShuffledDeck());
    setSelectedIndices([]);
    setMoves(0);
    setLocked(false);
  };

  const selectedBooth = LOUNGE_GAME_OPTIONS.find((b) => b.id === selectedBoothId)!;
  const boothPrice = selectedBooth.pricePerHour * hours;

  const handleBookBooth = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);
    setBookingDone(false);
    setBookingSubmitting(true);

    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await signInWithGoogle(lang);
      }
      if (!activeUser) {
        setBookingSubmitting(false);
        return;
      }

      const bookingRef = doc(collection(db, 'lounge_bookings'));
      try {
        await setDoc(bookingRef, {
          userId: activeUser.uid,
          bookingType: selectedBooth.bookingType,
          itemLabel: clampString(lang === 'ar' ? selectedBooth.nameAr : selectedBooth.nameEn, 120),
          date: bookDate,
          timeSlot: bookTime,
          durationHours: hours,
          tableNumber: clampString(tableNum, VALIDATION_LIMITS.TABLE_NUM_MAX),
          price: boothPrice,
          status: 'active',
          createdAt: serverTimestamp(),
        });
        setBookingDone(true);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `lounge_bookings/${bookingRef.id}`);
      }
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : t.toast.errorGeneric);
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="py-10 lg:py-14">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-12">
        {/* Games Lounge Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-4">
            <p className="text-xs font-semibold text-[#9A5B25]">{t.games.kicker}</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#231914] text-balance">
              {t.games.title}
            </h1>
            <p className="text-sm sm:text-base text-[#5C4D44] leading-relaxed">
              {t.games.subtitle}
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="aspect-[16/9] w-full rounded-xl overflow-hidden border border-[#E4DDD3] bg-[#231914]">
              <img
                src={GENERATED_IMAGES.games}
                alt={t.games.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Interactive Browser Arcade + VIP Lounge Booking */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4 border-t border-[#E4DDD3]">
          {/* Playable Mini-Games Column */}
          <div className="lg:col-span-6 bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Gamepad2 className="w-5 h-5 text-[#9A5B25]" />
                <h2 className="font-display text-xl font-bold text-[#231914]">
                  {t.games.arcadeTitle}
                </h2>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#F2EDE6] rounded-lg border border-[#E4DDD3]">
                <button
                  type="button"
                  onClick={() => setActiveGame('xo')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    activeGame === 'xo' ? 'bg-[#231914] text-white' : 'text-[#5C4D44]'
                  }`}
                >
                  {t.games.xoTab}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGame('memory')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    activeGame === 'memory' ? 'bg-[#231914] text-white' : 'text-[#5C4D44]'
                  }`}
                >
                  {t.games.memoryTab}
                </button>
              </div>
            </div>

            {activeGame === 'xo' ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setXoMode('ai');
                        resetXo();
                      }}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                        xoMode === 'ai'
                          ? 'border-[#9A5B25] bg-[#9A5B25]/10 text-[#9A5B25]'
                          : 'border-[#E4DDD3] text-[#5C4D44]'
                      }`}
                    >
                      {t.games.xoModeAi}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setXoMode('two');
                        resetXo();
                      }}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                        xoMode === 'two'
                          ? 'border-[#9A5B25] bg-[#9A5B25]/10 text-[#9A5B25]'
                          : 'border-[#E4DDD3] text-[#5C4D44]'
                      }`}
                    >
                      {t.games.xoModeTwo}
                    </button>
                  </div>

                  <div className="text-xs font-medium text-[#5C4D44] tabular-nums">
                    X: <strong className="text-[#231914]">{scores.X}</strong> ·{' '}
                    {xoMode === 'ai' ? t.games.xoBot : 'O'}:{' '}
                    <strong className="text-[#231914]">{scores.O}</strong>
                  </div>
                </div>

                {/* 3x3 Walnut & Brass Game Board */}
                <div className="max-w-[300px] mx-auto grid grid-cols-3 gap-2.5 p-3 rounded-xl bg-[#231914]">
                  {board.map((cell, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleCellClick(idx)}
                      className="aspect-square min-h-[72px] rounded-lg bg-[#FAF8F5] hover:bg-[#F2EDE6] flex items-center justify-center text-3xl font-bold font-mono transition-transform duration-150 active:scale-95 cursor-pointer"
                    >
                      {cell === 'X' && <span className="text-[#9A5B25]">X</span>}
                      {cell === 'O' && <span className="text-[#4A644B]">O</span>}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E4DDD3]">
                  <div className="text-sm font-semibold text-[#231914]">
                    {xoResult === 'DRAW'
                      ? t.games.xoDraw
                      : xoResult
                      ? `${t.games.xoWin} ${xoResult === 'X' ? t.games.xoPlayerX : xoMode === 'ai' ? t.games.xoBot : t.games.xoPlayerO}`
                      : `${t.games.xoTurn} ${turn}`}
                  </div>
                  <button
                    type="button"
                    onClick={resetXo}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.games.xoReset}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-center justify-between text-xs text-[#5C4D44] tabular-nums">
                  <span>
                    {t.games.memMoves} <strong className="text-[#231914]">{moves}</strong>
                  </span>
                  <span>
                    {t.games.memMatches}{' '}
                    <strong className="text-[#231914]">
                      {matchedPairs} / {MEMORY_SYMBOLS.length}
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2.5 max-w-md mx-auto">
                  {deck.map((card, idx) => {
                    const symbol = MEMORY_SYMBOLS.find((s) => s.id === card.symbolId)!;
                    const Icon = symbol.Icon;
                    const revealed = card.flipped || card.matched;
                    return (
                      <button
                        key={card.uid}
                        type="button"
                        onClick={() => handleMemoryCardClick(idx)}
                        className={`aspect-square min-h-[64px] rounded-xl border flex items-center justify-center transition-all duration-200 cursor-pointer ${
                          card.matched
                            ? 'bg-[#4A644B]/15 border-[#4A644B] text-[#4A644B]'
                            : revealed
                            ? 'bg-[#FAF8F5] border-[#9A5B25] text-[#9A5B25]'
                            : 'bg-[#231914] border-[#231914] text-[#D89B62] hover:bg-[#33241D]'
                        }`}
                      >
                        {revealed ? (
                          <Icon className="w-6 h-6" />
                        ) : (
                          <span className="font-display text-sm font-bold opacity-70">S</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E4DDD3]">
                  <div className="text-sm font-semibold text-[#4A644B] flex items-center gap-1.5">
                    {memoryWon && (
                      <>
                        <Award className="w-4 h-4" />
                        <span>{t.games.memWon}</span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={resetMemory}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.games.memReset}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Billiards, PS5 VIP & Board Games Reservation Column */}
          <div className="lg:col-span-6 bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-6 space-y-6">
            <h2 className="font-display text-xl font-bold text-[#231914]">
              {t.games.boothsTitle}
            </h2>

            <div className="space-y-3">
              {LOUNGE_GAME_OPTIONS.map((opt) => {
                const active = opt.id === selectedBoothId;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedBoothId(opt.id)}
                    className={`w-full text-start p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                      active
                        ? 'border-[#9A5B25] bg-[#9A5B25]/8'
                        : 'border-[#E4DDD3] bg-[#FAF8F5] hover:border-[#231914]/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#231914]">
                        {lang === 'ar' ? opt.nameAr : opt.nameEn}
                      </span>
                      <span className="text-sm font-bold text-[#9A5B25] tabular-nums shrink-0">
                        {opt.pricePerHour} {t.currency}/{t.games.hourUnit}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C4D44]">
                      {lang === 'ar' ? opt.descAr : opt.descEn} ·{' '}
                      {lang === 'ar' ? opt.playersAr : opt.playersEn}
                    </p>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleBookBooth} className="space-y-4 pt-2 border-t border-[#E4DDD3]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#231914]">
                    {t.games.dateLabel}
                  </label>
                  <input
                    type="date"
                    required
                    min={getTodayIso()}
                    value={bookDate}
                    onChange={(e) => setBookDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-xs text-[#231914] tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#231914]">
                    {t.games.timeLabel}
                  </label>
                  <select
                    value={bookTime}
                    onChange={(e) => setBookTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-xs text-[#231914] tabular-nums"
                  >
                    {['14:00', '16:00', '18:00', '20:00', '22:00', '23:30'].map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#231914]">
                    {t.games.hoursLabel}
                  </label>
                  <select
                    value={hours}
                    onChange={(e) => setHours(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-xs text-[#231914] tabular-nums"
                  >
                    {[1, 2, 3, 4].map((h) => (
                      <option key={h} value={h}>
                        {h} {t.games.hourUnit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedBooth.bookingType === 'board_games' && (
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#231914]">
                    {t.games.tableLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={VALIDATION_LIMITS.TABLE_NUM_MAX}
                    value={tableNum}
                    onChange={(e) => setTableNum(e.target.value)}
                    placeholder="7"
                    className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8F5] border border-[#E4DDD3] text-sm text-[#231914]"
                  />
                </div>
              )}

              {bookingError && <p className="text-xs text-red-700">{bookingError}</p>}

              {bookingDone && (
                <div className="flex items-center gap-2 text-xs font-semibold text-[#4A644B] bg-[#4A644B]/10 border border-[#4A644B]/30 rounded-lg px-3.5 py-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{t.games.bookingSuccess}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-4 pt-2">
                <div className="text-lg font-bold text-[#231914] tabular-nums">
                  {boothPrice} <span className="text-xs font-normal text-[#5C4D44]">{t.currency}</span>
                </div>
                <button
                  type="submit"
                  disabled={bookingSubmitting}
                  className="px-5 py-2.5 rounded-lg bg-[#9A5B25] text-white text-xs font-semibold hover:bg-[#7F481A] disabled:opacity-50 transition-colors cursor-pointer flex items-center gap-2"
                >
                  {bookingSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{t.games.bookBoothBtn}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
