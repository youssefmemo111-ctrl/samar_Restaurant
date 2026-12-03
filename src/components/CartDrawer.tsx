import { useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { TRANSLATIONS, type Language } from '../i18n';
import { useCart } from '../context/CartContext';
import { useFirebase } from '../context/FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { clampString, VALIDATION_LIMITS } from '../lib/validation';
import {
  DEFAULT_DELIVERY_CENTER,
  DeliveryLocationPicker,
  type LatLngPoint,
} from './DeliveryLocationPicker';

interface CartDrawerProps {
  lang: Language;
}

const DELIVERY_FEE_EGP = 35;

export function CartDrawer({ lang }: CartDrawerProps) {
  const t = TRANSLATIONS[lang];
  const {
    items,
    isDrawerOpen,
    setIsDrawerOpen,
    updateQuantity,
    removeItem,
    clearCart,
    subtotal,
    vat,
    total,
  } = useCart();
  const { user, signInWithGoogle } = useFirebase();

  const [serviceType, setServiceType] = useState<'dine_in' | 'pickup' | 'delivery'>('dine_in');
  const [tableNumber, setTableNumber] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [deliveryCoords, setDeliveryCoords] = useState<LatLngPoint>(DEFAULT_DELIVERY_CENTER);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);
  const [confirmedType, setConfirmedType] = useState<'dine_in' | 'pickup' | 'delivery'>('dine_in');

  if (!isDrawerOpen) return null;

  const deliveryFee = serviceType === 'delivery' ? DELIVERY_FEE_EGP : 0;
  const grandTotal = total + deliveryFee;

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setError(null);

    const cleanAddress = clampString(deliveryAddress, 240);
    const cleanPhone = clampString(deliveryPhone, VALIDATION_LIMITS.PHONE_MAX);
    const cleanNotes = clampString(deliveryNotes, 160);

    if (serviceType === 'delivery') {
      if (cleanAddress.length < 5 || !VALIDATION_LIMITS.PHONE_REGEX.test(cleanPhone)) {
        setError(t.cart.deliveryValidationError);
        return;
      }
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

      const orderRef = doc(collection(db, 'orders'));
      const orderPayload = {
        userId: activeUser.uid,
        customerName: clampString(activeUser.displayName || 'Guest', VALIDATION_LIMITS.NAME_MAX),
        serviceType,
        tableNumber:
          serviceType === 'dine_in'
            ? clampString(tableNumber || 'Host', VALIDATION_LIMITS.TABLE_NUM_MAX)
            : '',
        deliveryPhone: serviceType === 'delivery' ? cleanPhone : '',
        deliveryAddress: serviceType === 'delivery' ? cleanAddress : '',
        deliveryNotes: serviceType === 'delivery' ? cleanNotes : '',
        deliveryLat: serviceType === 'delivery' ? deliveryCoords.lat : 0,
        deliveryLng: serviceType === 'delivery' ? deliveryCoords.lng : 0,
        deliveryFee,
        items: items.slice(0, VALIDATION_LIMITS.ORDER_ITEMS_MAX).map((i) => ({
          sourceId: clampString(i.sourceId, 64),
          nameAr: clampString(i.nameAr, 120),
          nameEn: clampString(i.nameEn, 120),
          summary: clampString(lang === 'ar' ? i.summaryAr : i.summaryEn, 200),
          unitPrice: i.unitPrice,
          quantity: i.quantity,
        })),
        subtotal,
        vat,
        total: grandTotal,
        status: 'pending',
        createdAt: serverTimestamp(),
      };

      const batch = writeBatch(db);
      batch.set(orderRef, orderPayload);

      if (serviceType === 'delivery') {
        const itemsSummaryText = clampString(
          items
            .slice(0, VALIDATION_LIMITS.ORDER_ITEMS_MAX)
            .map((i) => `${i.quantity}x ${lang === 'ar' ? i.nameAr : i.nameEn}`)
            .join(lang === 'ar' ? '، ' : ', '),
          240
        );
        const activeOrderRef = doc(db, 'active_orders', orderRef.id);
        batch.set(activeOrderRef, {
          orderId: orderRef.id,
          userId: activeUser.uid,
          customerName: clampString(activeUser.displayName || 'Guest', VALIDATION_LIMITS.NAME_MAX),
          deliveryPhone: cleanPhone,
          deliveryAddress: cleanAddress,
          deliveryNotes: cleanNotes,
          deliveryLat: deliveryCoords.lat,
          deliveryLng: deliveryCoords.lng,
          itemsSummary: itemsSummaryText || 'Delivery Order',
          total: grandTotal,
          status: 'preparing',
          etaMinutes: 40,
          courierName: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${orderRef.id}`);
      }

      clearCart();
      setConfirmedType(serviceType);
      setConfirmedOrderId(orderRef.id.slice(0, 8).toUpperCase());
    } catch (err) {
      setError(err instanceof Error ? err.message : t.toast.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
      <div
        className={`w-full ${
          serviceType === 'delivery' && items.length > 0 && !confirmedOrderId
            ? 'max-w-lg'
            : 'max-w-md'
        } bg-[#FAF8F5] h-full flex flex-col border-s border-[#E4DDD3] shadow-2xl transition-all`}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E4DDD3]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#9A5B25]" />
            <h3 className="text-base font-bold text-[#231914]">{t.cart.title}</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsDrawerOpen(false);
              setConfirmedOrderId(null);
            }}
            aria-label={t.cart.close}
            className="p-2 rounded-lg text-[#5C4D44] hover:bg-[#F2EDE6] hover:text-[#231914] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {confirmedOrderId ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-5 py-8">
              <div className="w-14 h-14 rounded-full bg-[#4A644B]/15 text-[#4A644B] flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-lg font-bold text-[#231914]">{t.cart.confirmedTitle}</h4>
                <p className="text-sm text-[#5C4D44] max-w-xs">
                  {confirmedType === 'delivery'
                    ? t.cart.confirmedDeliveryDesc
                    : t.cart.confirmedDesc}
                </p>
              </div>
              <div className="px-5 py-3 rounded-lg bg-[#F2EDE6] border border-[#E4DDD3]">
                <div className="text-xs text-[#5C4D44]">{t.cart.orderNumber}</div>
                <div className="text-lg font-bold font-mono tabular-nums text-[#231914]">
                  #{confirmedOrderId}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrderId(null);
                  setIsDrawerOpen(false);
                }}
                className="px-5 py-2.5 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] transition-colors cursor-pointer"
              >
                {t.cart.close}
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-3 py-12">
              <ShoppingBag className="w-10 h-10 text-[#5C4D44]/40" />
              <h4 className="text-base font-semibold text-[#231914]">{t.cart.emptyTitle}</h4>
              <p className="text-sm text-[#5C4D44] max-w-xs">{t.cart.emptyDesc}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.cartId}
                  className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E4DDD3] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-[#231914]">
                        {lang === 'ar' ? item.nameAr : item.nameEn}
                      </div>
                      {(item.summaryAr || item.summaryEn) && (
                        <div className="text-xs text-[#5C4D44] leading-relaxed">
                          {lang === 'ar' ? item.summaryAr : item.summaryEn}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.cartId)}
                      aria-label={t.cart.remove}
                      className="text-[#5C4D44] hover:text-red-700 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#E4DDD3]/70">
                    <div className="flex items-center gap-2 bg-[#F2EDE6] rounded-lg px-2 py-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartId, -1)}
                        className="p-1 text-[#231914] hover:text-[#9A5B25] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-5 text-center text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartId, 1)}
                        className="p-1 text-[#231914] hover:text-[#9A5B25] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-sm font-bold text-[#231914] tabular-nums">
                      {item.unitPrice * item.quantity} {t.currency}
                    </div>
                  </div>
                </div>
              ))}

              {/* Service Type Selector: Dine-In, Pickup, Delivery */}
              <div className="pt-4 border-t border-[#E4DDD3] space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#231914]">{t.cart.orderTypeLabel}</div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setServiceType('dine_in')}
                      className={`py-2 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        serviceType === 'dine_in'
                          ? 'bg-[#231914] text-white border-[#231914]'
                          : 'bg-[#FFFFFF] text-[#5C4D44] border-[#E4DDD3]'
                      }`}
                    >
                      {t.cart.dineIn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setServiceType('pickup')}
                      className={`py-2 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        serviceType === 'pickup'
                          ? 'bg-[#231914] text-white border-[#231914]'
                          : 'bg-[#FFFFFF] text-[#5C4D44] border-[#E4DDD3]'
                      }`}
                    >
                      {t.cart.pickup}
                    </button>
                    <button
                      type="button"
                      onClick={() => setServiceType('delivery')}
                      className={`py-2 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        serviceType === 'delivery'
                          ? 'bg-[#9A5B25] text-white border-[#9A5B25]'
                          : 'bg-[#FFFFFF] text-[#5C4D44] border-[#E4DDD3]'
                      }`}
                    >
                      {t.cart.delivery}
                    </button>
                  </div>
                </div>

                {serviceType === 'dine_in' && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#5C4D44]">
                      {t.cart.tableNumLabel}
                    </label>
                    <input
                      type="text"
                      maxLength={VALIDATION_LIMITS.TABLE_NUM_MAX}
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder={t.cart.tablePlaceholder}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FFFFFF] border border-[#E4DDD3] text-sm text-[#231914] focus:outline-none focus:border-[#9A5B25]"
                    />
                  </div>
                )}

                {serviceType === 'delivery' && (
                  <div className="p-4 rounded-xl bg-[#F2EDE6] border border-[#E4DDD3] space-y-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#231914]">
                      <MapPin className="w-4 h-4 text-[#9A5B25]" />
                      <span>{t.cart.deliveryLocationTitle}</span>
                    </div>

                    <DeliveryLocationPicker
                      lang={lang}
                      position={deliveryCoords}
                      onChangePosition={setDeliveryCoords}
                      onSelectAddressText={(addr) => setDeliveryAddress(addr)}
                    />

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#231914]">
                        {t.cart.deliveryAddressLabel}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={240}
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder={t.cart.deliveryAddressPlaceholder}
                        className="w-full px-3.5 py-2 rounded-lg bg-[#FFFFFF] border border-[#E4DDD3] text-xs text-[#231914] focus:outline-none focus:border-[#9A5B25]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-[#231914]">
                          {t.cart.deliveryPhoneLabel}
                        </label>
                        <input
                          type="tel"
                          required
                          maxLength={VALIDATION_LIMITS.PHONE_MAX}
                          value={deliveryPhone}
                          onChange={(e) => setDeliveryPhone(e.target.value)}
                          placeholder={t.cart.deliveryPhonePlaceholder}
                          className="w-full px-3.5 py-2 rounded-lg bg-[#FFFFFF] border border-[#E4DDD3] text-xs text-[#231914] focus:outline-none focus:border-[#9A5B25]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-[#231914]">
                          {t.cart.deliveryNotesLabel}
                        </label>
                        <input
                          type="text"
                          maxLength={160}
                          value={deliveryNotes}
                          onChange={(e) => setDeliveryNotes(e.target.value)}
                          placeholder={t.cart.deliveryNotesPlaceholder}
                          className="w-full px-3.5 py-2 rounded-lg bg-[#FFFFFF] border border-[#E4DDD3] text-xs text-[#231914] focus:outline-none focus:border-[#9A5B25]"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && !confirmedOrderId && (
          <div className="p-5 border-t border-[#E4DDD3] bg-[#F2EDE6] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5C4D44]">
                <span>{t.cart.subtotal}</span>
                <span className="tabular-nums">
                  {subtotal} {t.currency}
                </span>
              </div>
              <div className="flex justify-between text-[#5C4D44]">
                <span>{t.cart.vat}</span>
                <span className="tabular-nums">
                  {vat} {t.currency}
                </span>
              </div>
              {deliveryFee > 0 && (
                <div className="flex justify-between text-[#5C4D44]">
                  <span>{t.cart.deliveryFee}</span>
                  <span className="tabular-nums">
                    {deliveryFee} {t.currency}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-[#231914] pt-2 border-t border-[#E4DDD3]">
                <span>{t.cart.total}</span>
                <span className="tabular-nums">
                  {grandTotal} {t.currency}
                </span>
              </div>
            </div>

            {error && <p className="text-xs text-red-700">{error}</p>}

            <button
              type="button"
              disabled={submitting}
              onClick={handleCheckout}
              className="w-full py-3 px-5 rounded-lg bg-[#9A5B25] text-white text-sm font-semibold hover:bg-[#7F481A] disabled:opacity-50 transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? t.cart.submitting : t.cart.checkout}</span>
            </button>

            {!user && (
              <p className="text-xs text-center text-[#5C4D44]">{t.cart.signInRequired}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
