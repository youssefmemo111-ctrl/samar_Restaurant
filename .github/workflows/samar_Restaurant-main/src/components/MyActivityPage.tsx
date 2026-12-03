import { useEffect, useState } from 'react';
import { LogOut, UserCheck } from 'lucide-react';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { SEATING_ZONES } from '../data/catalog';
import { TRANSLATIONS, type Language } from '../i18n';
import { useFirebase } from '../context/FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

interface MyActivityPageProps {
  lang: Language;
}

interface OrderRecord {
  id: string;
  serviceType: string;
  tableNumber: string;
  total: number;
  status: 'pending' | 'preparing' | 'ready';
  items: Array<{ nameAr: string; nameEn: string; quantity: number; unitPrice: number }>;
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
  tableNumber: string;
  status: 'queued' | 'cancelled';
}

export function MyActivityPage({ lang }: MyActivityPageProps) {
  const t = TRANSLATIONS[lang];
  const { user, authReady, signInWithGoogle, logout } = useFirebase();

  const [tab, setTab] = useState<'orders' | 'reservations' | 'lounge' | 'songs'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [loungeBookings, setLoungeBookings] = useState<LoungeBookingRecord[]>([]);
  const [songs, setSongs] = useState<SongRequestRecord[]>([]);

  useEffect(() => {
    if (!authReady || !user) return;

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), where('userId', '==', user.uid), orderBy('createdAt', 'desc')),
      (snap) => setOrders(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const unsubRes = onSnapshot(
      query(collection(db, 'reservations'), where('userId', '==', user.uid), orderBy('createdAt', 'desc')),
      (snap) => setReservations(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReservationRecord, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'reservations')
    );

    const unsubLounge = onSnapshot(
      query(collection(db, 'lounge_bookings'), where('userId', '==', user.uid), orderBy('createdAt', 'desc')),
      (snap) => setLoungeBookings(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LoungeBookingRecord, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'lounge_bookings')
    );

    const unsubSongs = onSnapshot(
      query(collection(db, 'song_requests'), where('userId', '==', user.uid), orderBy('createdAt', 'desc')),
      (snap) => setSongs(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SongRequestRecord, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'song_requests')
    );

    return () => {
      unsubOrders();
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
                      <div className="pt-2 border-t border-[#E4DDD3]/70 flex items-center justify-between text-sm font-bold text-[#231914]">
                        <span>
                          {ord.serviceType === 'dine_in'
                            ? `${t.cart.dineIn} ${ord.tableNumber ? `· ${ord.tableNumber}` : ''}`
                            : t.cart.pickup}
                        </span>
                        <span className="tabular-nums">
                          {ord.total} {t.currency}
                        </span>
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
