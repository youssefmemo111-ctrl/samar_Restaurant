import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChefHat,
  Clock,
  Coffee,
  LogOut,
  MapPin,
  PackageCheck,
  Radio,
  Truck,
  UserCheck,
  Utensils,
} from 'lucide-react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  type Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { SEATING_ZONES } from '../data/catalog';
import { TRANSLATIONS, type Language } from '../i18n';
import { useFirebase } from '../context/FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { LoyaltyProgressViz } from './LoyaltyProgressViz';
import { SpendingTrendsChart } from './SpendingTrendsChart';

interface MyActivityPageProps {
  lang: Language;
}

interface OrderRecord {
  id: string;
  serviceType: string;
  tableNumber: string;
  deliveryPhone?: string;
  deliveryAddress?: string;
  deliveryNotes?: string;
  deliveryLat?: number;
  deliveryLng?: number;
  deliveryFee?: number;
  total: number;
  status: 'pending' | 'preparing' | 'ready';
  items: Array<{ nameAr: string; nameEn: string; quantity: number; unitPrice: number }>;
  createdAt?: Timestamp | null;
}

interface ReservationRecord {
  id: string;
  guestName: string;
  date: string;
  timeSlot: string;
  zone: string;
  slotKey: string;
  partySize: number;
  status: 'confirmed' | 'cancelled';
}

interface LoungeBookingRecord {
  id: string;
  bookingType: string;
  itemLabel: string;
  date: string;
  timeSlot: string;
  durationHours: number;
  tableNumber: string;
  price: number;
  status: 'active' | 'cancelled';
}

interface SongRequestRecord {
  id: string;
  songTitle: string;
  artistName: string;
  showId?: string;
  tableNumber: string;
  status: 'queued' | 'played' | 'cancelled';
  createdAt?: Timestamp | null;
}

interface ActiveOrderRecord {
  id: string;
  orderId: string;
  userId: string;
  customerName: string;
  deliveryPhone: string;
  deliveryAddress: string;
  deliveryNotes: string;
  deliveryLat: number;
  deliveryLng: number;
  itemsSummary: string;
  total: number;
  status: 'preparing' | 'out_for_delivery' | 'delivered';
  etaMinutes: number;
  courierName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

function getCreatedAtMs(record: { createdAt?: Timestamp | null }): number {
  if (record.createdAt && typeof record.createdAt.toMillis === 'function') {
    return record.createdAt.toMillis();
  }
  return Date.now();
}

const DRINK_REWARD_POINTS = 150;
const MEAL_REWARD_POINTS = 400;
const DELIVERY_ADMIN_EMAIL = 'youssefmemo111@gmail.com';

export function MyActivityPage({ lang }: MyActivityPageProps) {
  const t = TRANSLATIONS[lang];
  const { user, authReady, signInWithGoogle, logout } = useFirebase();

  const [tab, setTab] = useState<'orders' | 'reservations' | 'lounge' | 'songs'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [activeOrders, setActiveOrders] = useState<ActiveOrderRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [loungeBookings, setLoungeBookings] = useState<LoungeBookingRecord[]>([]);
  const [songs, setSongs] = useState<SongRequestRecord[]>([]);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const isDeliveryAdmin = Boolean(user && user.email === DELIVERY_ADMIN_EMAIL);

  const loyalty = useMemo(() => {
    const totalSpent = orders.reduce((sum, ord) => sum + Math.max(0, Number(ord.total || 0)), 0);
    const points = orders.reduce(
      (sum, ord) => sum + Math.floor(Math.max(0, Number(ord.total || 0)) / 10),
      0
    );

    const tierLabel =
      points >= 400
        ? t.activity.loyalty.tierGold
        : points >= 150
        ? t.activity.loyalty.tierCopper
        : t.activity.loyalty.tierBronze;

    const drinkProgress = Math.min(100, Math.round((points / DRINK_REWARD_POINTS) * 100));
    const mealProgress = Math.min(100, Math.round((points / MEAL_REWARD_POINTS) * 100));

    const nextTarget = points < DRINK_REWARD_POINTS ? DRINK_REWARD_POINTS : MEAL_REWARD_POINTS;
    const nextTitle =
      points < DRINK_REWARD_POINTS
        ? t.activity.loyalty.drinkRewardTitle
        : t.activity.loyalty.mealRewardTitle;
    const nextProgress = Math.min(100, Math.round((points / nextTarget) * 100));
    const nextRemaining = Math.max(0, nextTarget - points);

    return {
      totalSpent: Math.round(totalSpent),
      points,
      tierLabel,
      drinkProgress,
      mealProgress,
      drinkRemaining: Math.max(0, DRINK_REWARD_POINTS - points),
      mealRemaining: Math.max(0, MEAL_REWARD_POINTS - points),
      drinkUnlocked: points >= DRINK_REWARD_POINTS,
      mealUnlocked: points >= MEAL_REWARD_POINTS,
      nextTarget,
      nextTitle,
      nextProgress,
      nextRemaining,
    };
  }, [orders, t]);

  useEffect(() => {
    if (!authReady || !user) return;

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), where('userId', '==', user.uid), limit(50)),
      (snap) => {
        const rows = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<OrderRecord, 'id'> & { createdAt?: Timestamp | null }),
          }))
          .sort((a, b) => getCreatedAtMs(b) - getCreatedAtMs(a));
        setOrders(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const unsubRes = onSnapshot(
      query(collection(db, 'reservations'), where('userId', '==', user.uid), limit(50)),
      (snap) => {
        const rows = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ReservationRecord, 'id'> & { createdAt?: Timestamp | null }),
          }))
          .sort((a, b) => getCreatedAtMs(b) - getCreatedAtMs(a));
        setReservations(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'reservations')
    );

    const unsubLounge = onSnapshot(
      query(collection(db, 'lounge_bookings'), where('userId', '==', user.uid), limit(50)),
      (snap) => {
        const rows = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<LoungeBookingRecord, 'id'> & { createdAt?: Timestamp | null }),
          }))
          .sort((a, b) => getCreatedAtMs(b) - getCreatedAtMs(a));
        setLoungeBookings(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'lounge_bookings')
    );

    const unsubSongs = onSnapshot(
      query(collection(db, 'song_requests'), where('userId', '==', user.uid), limit(50)),
      (snap) => {
        const rows = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SongRequestRecord, 'id'>),
          }))
          .sort((a, b) => getCreatedAtMs(b) - getCreatedAtMs(a));
        setSongs(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'song_requests')
    );

    const unsubActiveOrders = onSnapshot(
      query(collection(db, 'active_orders'), where('userId', '==', user.uid), limit(25)),
      (snap) => {
        const rows = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ActiveOrderRecord, 'id'>),
          }))
          .sort((a, b) => getCreatedAtMs(b) - getCreatedAtMs(a));
        setActiveOrders(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'active_orders')
    );

    return () => {
      unsubOrders();
      unsubActiveOrders();
      unsubRes();
      unsubLounge();
      unsubSongs();
    };
  }, [authReady, user]);

  const handleCancelReservation = async (res: ReservationRecord) => {
    if (res.status === 'cancelled') return;
    const resRef = doc(db, 'reservations', res.id);
    const slotRef = doc(db, 'slot_availability', res.slotKey);

    try {
      await runTransaction(db, async (tx) => {
        const slotSnap = await tx.get(slotRef);
        if (slotSnap.exists()) {
          const current = Number(slotSnap.data().bookedCount || 0);
          if (current > 0) {
            tx.update(slotRef, { bookedCount: current - 1, updatedAt: serverTimestamp() });
          }
        }
        tx.update(resRef, { status: 'cancelled' });
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reservations/${res.id}`);
    }
  };

  const handleCancelLounge = async (id: string) => {
    try {
      await updateDoc(doc(db, 'lounge_bookings', id), { status: 'cancelled' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `lounge_bookings/${id}`);
    }
  };

  const handleCancelSong = async (id: string) => {
    try {
      await updateDoc(doc(db, 'song_requests', id), { status: 'cancelled' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `song_requests/${id}`);
    }
  };

  const handleUpdateActiveOrderStatus = async (
    order: ActiveOrderRecord,
    nextStatus: 'out_for_delivery' | 'delivered'
  ) => {
    if (order.status === 'delivered') return;
    setUpdatingOrderId(order.id);
    try {
      const payload: Record<string, unknown> = {
        status: nextStatus,
        etaMinutes: nextStatus === 'delivered' ? 0 : 18,
        updatedAt: serverTimestamp(),
      };
      if (isDeliveryAdmin && nextStatus === 'out_for_delivery' && !order.courierName) {
        payload.courierName = lang === 'ar' ? 'كريم · مندوب سمّار' : 'Karim · SAMMAR Rider';
      }
      await updateDoc(doc(db, 'active_orders', order.id), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `active_orders/${order.id}`);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return (
    <section className="py-12 lg:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4DDD3] pb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#231914]">
            {t.activity.title}
          </h1>
          {user && (
            <div className="flex items-center gap-4 text-xs text-[#5C4D44]">
              <span>{user.displayName || user.email}</span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E4DDD3] bg-[#FFFFFF] text-[#9A5B25] font-semibold hover:border-[#9A5B25] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.activity.signOutBtn}</span>
              </button>
            </div>
          )}
        </div>

        {!user ? (
          <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-12 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#F2EDE6] border border-[#E4DDD3] flex items-center justify-center text-[#9A5B25]">
              <UserCheck className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-[#231914]">{t.activity.signInTitle}</h2>
              <p className="text-sm text-[#5C4D44] max-w-md mx-auto">{t.activity.signInDesc}</p>
            </div>
            <button
              type="button"
              onClick={() => signInWithGoogle(lang)}
              className="px-6 py-3 rounded-lg bg-[#231914] text-white text-sm font-semibold hover:bg-[#9A5B25] transition-colors cursor-pointer"
            >
              {t.activity.signInBtn}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* User Profile & Loyalty Points Card */}
            <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-2xl p-6 sm:p-7 space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Profile'}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-full object-cover border border-[#E4DDD3] shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-[#231914] text-[#FAF8F5] flex items-center justify-center font-display text-xl font-bold shrink-0">
                      {(user.displayName || user.email || 'S').slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#9A5B25]">
                        {t.activity.loyalty.memberLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#F2EDE6] border border-[#E4DDD3] text-[11px] font-semibold text-[#231914]">
                        <Award className="w-3 h-3 text-[#9A5B25]" />
                        {loyalty.tierLabel}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-[#231914]">
                      {user.displayName || user.email}
                    </h2>
                    <p className="text-xs text-[#5C4D44]">{t.activity.loyalty.earnRule}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
                  <div className="px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#E4DDD3]">
                    <div className="text-[11px] text-[#5C4D44]">{t.activity.loyalty.pointsUnit}</div>
                    <div className="text-xl font-bold text-[#9A5B25] tabular-nums">
                      {loyalty.points}
                    </div>
                  </div>
                  <div className="px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#E4DDD3]">
                    <div className="text-[11px] text-[#5C4D44]">
                      {t.activity.loyalty.ordersCountLabel}
                    </div>
                    <div className="text-xl font-bold text-[#231914] tabular-nums">
                      {orders.length}
                    </div>
                  </div>
                  <div className="px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#E4DDD3]">
                    <div className="text-[11px] text-[#5C4D44]">
                      {t.activity.loyalty.totalSpentLabel}
                    </div>
                    <div className="text-base sm:text-lg font-bold text-[#231914] tabular-nums">
                      {loyalty.totalSpent} <span className="text-xs font-medium">{t.currency}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dynamic Multi-Milestone Progress Bar Visualization */}
              <LoyaltyProgressViz
                lang={lang}
                points={loyalty.points}
                drinkTarget={DRINK_REWARD_POINTS}
                mealTarget={MEAL_REWARD_POINTS}
                orders={orders}
              />

              {loyalty.mealUnlocked && (
                <p className="text-xs text-[#4A644B] font-medium">
                  {t.activity.loyalty.allUnlockedMsg}
                </p>
              )}

              {/* Individual Drink & Meal Milestone Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4DDD3] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#231914]">
                      <Coffee className="w-4 h-4 text-[#9A5B25]" />
                      <span>{t.activity.loyalty.drinkRewardTitle}</span>
                    </div>
                    {loyalty.drinkUnlocked ? (
                      <span className="px-2 py-0.5 rounded bg-[#4A644B]/15 text-[#4A644B] text-[11px] font-bold">
                        {t.activity.loyalty.unlockedBadge}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-[#5C4D44] tabular-nums">
                        {t.activity.loyalty.drinkRewardTarget}
                      </span>
                    )}
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#E4DDD3] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        loyalty.drinkUnlocked ? 'bg-[#4A644B]' : 'bg-[#9A5B25]'
                      }`}
                      style={{ width: `${loyalty.drinkProgress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-[#5C4D44] tabular-nums">
                    <span>
                      {Math.min(loyalty.points, DRINK_REWARD_POINTS)} / {DRINK_REWARD_POINTS}{' '}
                      {t.activity.loyalty.pointsUnit}
                    </span>
                    {!loyalty.drinkUnlocked && (
                      <span>
                        {loyalty.drinkRemaining} {t.activity.loyalty.pointsUnit}{' '}
                        {t.activity.loyalty.pointsLeft}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4DDD3] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#231914]">
                      <Utensils className="w-4 h-4 text-[#9A5B25]" />
                      <span>{t.activity.loyalty.mealRewardTitle}</span>
                    </div>
                    {loyalty.mealUnlocked ? (
                      <span className="px-2 py-0.5 rounded bg-[#4A644B]/15 text-[#4A644B] text-[11px] font-bold">
                        {t.activity.loyalty.unlockedBadge}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-[#5C4D44] tabular-nums">
                        {t.activity.loyalty.mealRewardTarget}
                      </span>
                    )}
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#E4DDD3] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        loyalty.mealUnlocked ? 'bg-[#4A644B]' : 'bg-[#9A5B25]'
                      }`}
                      style={{ width: `${loyalty.mealProgress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-[#5C4D44] tabular-nums">
                    <span>
                      {Math.min(loyalty.points, MEAL_REWARD_POINTS)} / {MEAL_REWARD_POINTS}{' '}
                      {t.activity.loyalty.pointsUnit}
                    </span>
                    {!loyalty.mealUnlocked && (
                      <span>
                        {loyalty.mealRemaining} {t.activity.loyalty.pointsUnit}{' '}
                        {t.activity.loyalty.pointsLeft}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Real-Time Active Delivery Order Tracker */}
            <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-2xl p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Truck className="w-5 h-5 text-[#9A5B25]" />
                    <h2 className="font-display text-xl font-bold text-[#231914]">
                      {t.activity.deliveryTracker.title}
                    </h2>
                  </div>
                  <p className="text-xs text-[#5C4D44]">{t.activity.deliveryTracker.subtitle}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#4A644B]/10 border border-[#4A644B]/25 text-[11px] font-semibold text-[#4A644B]">
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  <span>{t.activity.deliveryTracker.liveBadge}</span>
                </span>
              </div>

              {activeOrders.length === 0 ? (
                <div className="p-5 rounded-xl bg-[#FAF8F5] border border-[#E4DDD3] text-xs text-[#5C4D44]">
                  {t.activity.deliveryTracker.empty}
                </div>
              ) : (
                <div className="space-y-4">
                  {activeOrders.map((ord) => {
                    const stepIndex =
                      ord.status === 'delivered' ? 2 : ord.status === 'out_for_delivery' ? 1 : 0;
                    const steps = [
                      {
                        key: 'preparing',
                        label: t.activity.deliveryTracker.steps.preparing,
                        icon: ChefHat,
                      },
                      {
                        key: 'out_for_delivery',
                        label: t.activity.deliveryTracker.steps.out_for_delivery,
                        icon: Truck,
                      },
                      {
                        key: 'delivered',
                        label: t.activity.deliveryTracker.steps.delivered,
                        icon: PackageCheck,
                      },
                    ] as const;

                    return (
                      <article
                        key={ord.id}
                        className="p-5 rounded-xl bg-[#FAF8F5] border border-[#E4DDD3] space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-mono font-bold text-[#231914]">
                                #{ord.orderId.slice(0, 8).toUpperCase()}
                              </span>
                              <span className="text-[#5C4D44]">·</span>
                              <span className="font-bold text-[#231914] tabular-nums">
                                {ord.total} {t.currency}
                              </span>
                            </div>
                            <p className="text-xs text-[#5C4D44]">{ord.itemsSummary}</p>
                          </div>

                          <div className="flex items-center gap-2">
                            {ord.status !== 'delivered' && ord.etaMinutes > 0 && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FFFFFF] border border-[#E4DDD3] text-[11px] font-semibold text-[#231914] tabular-nums">
                                <Clock className="w-3.5 h-3.5 text-[#9A5B25]" />
                                <span>
                                  {t.activity.deliveryTracker.etaLabel} {ord.etaMinutes}{' '}
                                  {t.activity.deliveryTracker.minUnit}
                                </span>
                              </span>
                            )}
                            <span
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                                ord.status === 'delivered'
                                  ? 'bg-[#4A644B]/15 text-[#4A644B]'
                                  : ord.status === 'out_for_delivery'
                                  ? 'bg-[#9A5B25] text-white'
                                  : 'bg-[#231914] text-white'
                              }`}
                            >
                              {t.activity.deliveryTracker.steps[ord.status]}
                            </span>
                          </div>
                        </div>

                        {/* 3-Stage Live Progress Stepper */}
                        <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-1">
                          {steps.map((step, idx) => {
                            const Icon = step.icon;
                            const isReached = idx <= stepIndex;
                            const isCurrent = idx === stepIndex;
                            return (
                              <div key={step.key} className="space-y-2">
                                <div className="h-1.5 w-full rounded-full bg-[#E4DDD3] overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-500 ${
                                      ord.status === 'delivered' && isReached
                                        ? 'bg-[#4A644B]'
                                        : isReached
                                        ? 'bg-[#9A5B25]'
                                        : 'bg-transparent'
                                    }`}
                                    style={{ width: isReached ? '100%' : '0%' }}
                                  />
                                </div>
                                <div
                                  className={`flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold ${
                                    isCurrent
                                      ? 'text-[#231914]'
                                      : isReached
                                      ? 'text-[#4A644B]'
                                      : 'text-[#5C4D44]/60'
                                  }`}
                                >
                                  <Icon className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">{step.label}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Delivery Address, Pin, Courier & Status Actions */}
                        <div className="pt-3 border-t border-[#E4DDD3] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div className="space-y-1 text-[#5C4D44]">
                            <div className="flex items-start gap-1.5 text-[#231914] font-medium">
                              <MapPin className="w-3.5 h-3.5 text-[#9A5B25] shrink-0 mt-0.5" />
                              <span>{ord.deliveryAddress}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                              <span>
                                {t.activity.deliveryTracker.courierLabel}{' '}
                                <strong className="text-[#231914]">
                                  {ord.courierName || t.activity.deliveryTracker.courierDefault}
                                </strong>
                              </span>
                              {ord.deliveryLat !== 0 && ord.deliveryLng !== 0 && (
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${ord.deliveryLat},${ord.deliveryLng}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-[#9A5B25] hover:underline"
                                >
                                  {t.activity.viewDeliveryPin}
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {isDeliveryAdmin && ord.status === 'preparing' && (
                              <button
                                type="button"
                                disabled={updatingOrderId === ord.id}
                                onClick={() =>
                                  void handleUpdateActiveOrderStatus(ord, 'out_for_delivery')
                                }
                                className="px-3 py-1.5 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] disabled:opacity-50 transition-colors cursor-pointer"
                              >
                                {t.activity.deliveryTracker.markOutBtn}
                              </button>
                            )}
                            {ord.status === 'out_for_delivery' && (
                              <button
                                type="button"
                                disabled={updatingOrderId === ord.id}
                                onClick={() => void handleUpdateActiveOrderStatus(ord, 'delivered')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4A644B] text-white text-xs font-semibold hover:bg-[#3A503B] disabled:opacity-50 transition-colors cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>
                                  {isDeliveryAdmin
                                    ? t.activity.deliveryTracker.markDeliveredAdminBtn
                                    : t.activity.deliveryTracker.confirmDeliveredBtn}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Past-Month Spending Trends & Order Frequency (Recharts) */}
            <SpendingTrendsChart lang={lang} orders={orders} />

            <div className="flex flex-wrap items-center gap-2 p-1 bg-[#F2EDE6] rounded-lg border border-[#E4DDD3] w-fit">
              <button
                type="button"
                onClick={() => setTab('orders')}
                className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                  tab === 'orders' ? 'bg-[#231914] text-white' : 'text-[#5C4D44]'
                }`}
              >
                {t.activity.ordersTab} ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('reservations')}
                className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                  tab === 'reservations' ? 'bg-[#231914] text-white' : 'text-[#5C4D44]'
                }`}
              >
                {t.activity.reservationsTab} ({reservations.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('lounge')}
                className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                  tab === 'lounge' ? 'bg-[#231914] text-white' : 'text-[#5C4D44]'
                }`}
              >
                {t.activity.loungeTab} ({loungeBookings.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('songs')}
                className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                  tab === 'songs' ? 'bg-[#231914] text-white' : 'text-[#5C4D44]'
                }`}
              >
                {t.activity.songsTab} ({songs.length})
              </button>
            </div>

            {tab === 'orders' && (
              orders.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-10 text-center text-sm text-[#5C4D44]">
                  {t.activity.noOrders}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {orders.map((ord) => (
                    <div key={ord.id} className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E4DDD3] space-y-3">
                      <div className="flex items-center justify-between text-xs text-[#5C4D44]">
                        <span className="font-mono font-semibold text-[#231914]">
                          #{ord.id.slice(0, 8).toUpperCase()}
                        </span>
                        <span className="font-semibold text-[#9A5B25]">
                          {t.activity.statuses[ord.status] || ord.status}
                        </span>
                      </div>
                      <div className="space-y-1 text-sm text-[#231914]">
                        {ord.items?.map((item, idx) => (
                          <div key={idx} className="flex justify-between gap-3">
                            <span>
                              <span className="tabular-nums font-medium">{item.quantity}x</span>{' '}
                              {lang === 'ar' ? item.nameAr : item.nameEn}
                            </span>
                            <span className="tabular-nums text-[#5C4D44]">
                              {item.unitPrice * item.quantity} {t.currency}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="pt-2 border-t border-[#E4DDD3]/70 space-y-2">
                        <div className="flex items-center justify-between text-sm font-bold text-[#231914]">
                          <span>
                            {ord.serviceType === 'delivery'
                              ? t.cart.delivery
                              : ord.serviceType === 'dine_in'
                              ? `${t.cart.dineIn} ${ord.tableNumber ? `· ${ord.tableNumber}` : ''}`
                              : t.cart.pickup}
                          </span>
                          <span className="tabular-nums">
                            {ord.total} {t.currency}
                          </span>
                        </div>
                        {ord.serviceType === 'delivery' && ord.deliveryAddress && (
                          <div className="text-xs text-[#5C4D44] space-y-1 bg-[#FAF8F5] border border-[#E4DDD3] rounded-lg p-3">
                            <div className="font-medium text-[#231914]">{ord.deliveryAddress}</div>
                            {(ord.deliveryNotes || ord.deliveryPhone) && (
                              <div>
                                {ord.deliveryNotes ? `${ord.deliveryNotes} · ` : ''}
                                {ord.deliveryPhone || ''}
                              </div>
                            )}
                            {typeof ord.deliveryLat === 'number' &&
                              typeof ord.deliveryLng === 'number' &&
                              ord.deliveryLat !== 0 &&
                              ord.deliveryLng !== 0 && (
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${ord.deliveryLat},${ord.deliveryLng}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-block font-semibold text-[#9A5B25] hover:underline"
                                >
                                  {t.activity.viewDeliveryPin}
                                </a>
                              )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {tab === 'reservations' && (
              reservations.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-10 text-center text-sm text-[#5C4D44]">
                  {t.activity.noReservations}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {reservations.map((res) => {
                    const zoneObj = SEATING_ZONES.find((z) => z.id === res.zone);
                    return (
                      <div
                        key={res.id}
                        className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E4DDD3] flex items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="text-xs text-[#5C4D44]">
                            <span className="font-mono font-semibold text-[#231914]">
                              #{res.id.slice(0, 8).toUpperCase()}
                            </span>{' '}
                            ·{' '}
                            <span className={res.status === 'confirmed' ? 'text-[#4A644B] font-semibold' : ''}>
                              {t.activity.statuses[res.status] || res.status}
                            </span>
                          </div>
                          <div className="text-sm font-bold text-[#231914]">
                            {zoneObj ? (lang === 'ar' ? zoneObj.nameAr : zoneObj.nameEn) : res.zone}
                          </div>
                          <div className="text-xs text-[#5C4D44] tabular-nums">
                            {res.date} · {res.timeSlot} · {res.partySize} {t.reservation.guestsUnit}
                          </div>
                        </div>
                        {res.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => handleCancelReservation(res)}
                            className="px-3.5 py-2 rounded-lg border border-[#E4DDD3] text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                          >
                            {t.activity.cancelBooking}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )
            )}

            {tab === 'lounge' && (
              loungeBookings.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-10 text-center text-sm text-[#5C4D44]">
                  {t.activity.noLounge}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {loungeBookings.map((b) => (
                    <div
                      key={b.id}
                      className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E4DDD3] flex items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="text-xs text-[#5C4D44]">
                          <span className="font-semibold text-[#9A5B25]">
                            {t.activity.statuses[b.status] || b.status}
                          </span>{' '}
                          · <span className="tabular-nums">{b.date} · {b.timeSlot}</span>
                        </div>
                        <div className="text-sm font-bold text-[#231914]">{b.itemLabel}</div>
                        <div className="text-xs text-[#5C4D44] tabular-nums">
                          {b.price > 0 ? `${b.price} ${t.currency}` : t.shisha.serviceTitle}
                          {b.tableNumber ? ` · ${t.cart.tableNumLabel} ${b.tableNumber}` : ''}
                        </div>
                      </div>
                      {b.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => handleCancelLounge(b.id)}
                          className="px-3.5 py-2 rounded-lg border border-[#E4DDD3] text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                        >
                          {t.activity.cancelBooking}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )
            )}

            {tab === 'songs' && (
              songs.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl p-10 text-center text-sm text-[#5C4D44]">
                  {t.activity.noSongs}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {songs.map((s) => (
                    <div
                      key={s.id}
                      className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E4DDD3] flex items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-[#9A5B25]">
                          {t.activity.statuses[s.status] || s.status}
                        </div>
                        <div className="text-sm font-bold text-[#231914]">
                          {s.songTitle} · <span className="font-normal text-[#5C4D44]">{s.artistName}</span>
                        </div>
                      </div>
                      {s.status === 'queued' && (
                        <button
                          type="button"
                          onClick={() => handleCancelSong(s.id)}
                          className="px-3.5 py-2 rounded-lg border border-[#E4DDD3] text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                        >
                          {t.music.cancelSong}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        )}
      </div>
    </section>
  );
}
