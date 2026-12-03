import { useEffect, useMemo, useState } from 'react';
import { Check, Leaf, Minus, Plus, X } from 'lucide-react';
import type { MenuItem } from '../data/catalog';
import { TRANSLATIONS, type Language } from '../i18n';
import { useCart } from '../context/CartContext';
import {
  computeCustomizedNutrition,
  DEFAULT_MENU_NUTRITION,
  type MenuNutritionRecord,
} from '../lib/menuNutrition';
import { clampString, VALIDATION_LIMITS } from '../lib/validation';

interface CustomizeItemModalProps {
  item: MenuItem | null;
  lang: Language;
  nutrition?: MenuNutritionRecord;
  onClose: () => void;
}

export function CustomizeItemModal({
  item,
  lang,
  nutrition,
  onClose,
}: CustomizeItemModalProps) {
  const t = TRANSLATIONS[lang];
  const { addItem, showToast } = useCart();

  const [selectedSizeId, setSelectedSizeId] = useState<string>('');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (item) {
      setSelectedSizeId(item.sizes[0]?.id ?? '');
      setSelectedAddons([]);
      setNotes('');
      setQuantity(1);
    }
  }, [item]);

  const effectiveNutrition = useMemo(() => {
    if (!item) return null;
    const baseNutrition =
      nutrition ??
      DEFAULT_MENU_NUTRITION[item.id] ?? {
        itemId: item.id,
        calories: item.calories,
        proteinG: 0,
        carbsG: 0,
        fatG: 0,
        fiberG: 0,
        sugarG: 0,
        sodiumMg: 0,
        caffeineMg: 0,
        allergensAr: '',
        allergensEn: '',
        isLowCalorie: item.calories <= 250,
      };
    const sizeId = selectedSizeId || item.sizes[0]?.id || '';
    return computeCustomizedNutrition(baseNutrition, sizeId, selectedAddons);
  }, [item, nutrition, selectedSizeId, selectedAddons]);

  if (!item) return null;

  const sizeObj = item.sizes.find((s) => s.id === selectedSizeId) ?? item.sizes[0];
  const addonObjs = item.addons.filter((a) => selectedAddons.includes(a.id));
  const unitPrice =
    item.price +
    (sizeObj?.priceDelta ?? 0) +
    addonObjs.reduce((sum, a) => sum + a.priceDelta, 0);

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAdd = () => {
    const cleanNotes = clampString(notes, VALIDATION_LIMITS.NOTES_MAX);
    const summaryArParts = [
      sizeObj?.labelAr,
      ...addonObjs.map((a) => a.labelAr),
      cleanNotes ? cleanNotes : null,
    ].filter(Boolean);
    const summaryEnParts = [
      sizeObj?.labelEn,
      ...addonObjs.map((a) => a.labelEn),
      cleanNotes ? cleanNotes : null,
    ].filter(Boolean);

    addItem({
      sourceId: item.id,
      nameAr: item.nameAr,
      nameEn: item.nameEn,
      summaryAr: summaryArParts.join(' · '),
      summaryEn: summaryEnParts.join(' · '),
      unitPrice,
      quantity,
      imageUrl: item.imageUrl,
    });
    showToast(t.toast.addedToCart);
    onClose();
  };

  const allergensText =
    lang === 'ar' ? effectiveNutrition?.allergensAr : effectiveNutrition?.allergensEn;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FAF8F5] border border-[#E4DDD3] rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-start justify-between gap-4 p-5 border-b border-[#E4DDD3]">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-[#231914]">
              {lang === 'ar' ? item.nameAr : item.nameEn}
            </h3>
            <p className="text-xs text-[#5C4D44]">
              {lang === 'ar' ? item.descAr : item.descEn}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.modal.close}
            className="p-2 rounded-lg text-[#5C4D44] hover:bg-[#F2EDE6] hover:text-[#231914] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* Live Firestore Nutritional Information */}
          {effectiveNutrition && (
            <div
              className={`rounded-xl border p-4 space-y-3 ${
                effectiveNutrition.isLowCalorie
                  ? 'bg-[#F4F9F6] border-[#2F6F4E]/35'
                  : 'bg-[#FFFFFF] border-[#E4DDD3]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#231914]">
                  {t.modal.nutritionTitle}{' '}
                  <span className="font-normal text-[#5C4D44]">· {t.modal.perServing}</span>
                </div>
                {effectiveNutrition.isLowCalorie && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F6F4E]">
                    <Leaf className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.modal.lowCalorieBadge}</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2 pt-1 border-t border-[#E4DDD3]/70">
                <div className="space-y-0.5">
                  <div className="text-[11px] text-[#5C4D44]">{t.modal.calories}</div>
                  <div className="text-sm font-bold text-[#231914] tabular-nums">
                    {effectiveNutrition.calories}{' '}
                    <span className="text-[11px] font-normal text-[#5C4D44]">{t.menu.kcal}</span>
                  </div>
                </div>
                <div className="space-y-0.5">
                  <div className="text-[11px] text-[#5C4D44]">{t.modal.protein}</div>
                  <div className="text-sm font-bold text-[#231914] tabular-nums">
                    {effectiveNutrition.proteinG}
                    <span className="text-[11px] font-normal text-[#5C4D44]"> {t.menu.gramUnit}</span>
                  </div>
                </div>
                <div className="space-y-0.5">
                  <div className="text-[11px] text-[#5C4D44]">{t.modal.carbs}</div>
                  <div className="text-sm font-bold text-[#231914] tabular-nums">
                    {effectiveNutrition.carbsG}
                    <span className="text-[11px] font-normal text-[#5C4D44]"> {t.menu.gramUnit}</span>
                  </div>
                </div>
                <div className="space-y-0.5">
                  <div className="text-[11px] text-[#5C4D44]">{t.modal.fat}</div>
                  <div className="text-sm font-bold text-[#231914] tabular-nums">
                    {effectiveNutrition.fatG}
                    <span className="text-[11px] font-normal text-[#5C4D44]"> {t.menu.gramUnit}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C4D44] tabular-nums pt-2 border-t border-[#E4DDD3]/70">
                <span>
                  {t.modal.fiber}: {effectiveNutrition.fiberG}
                  {t.menu.gramUnit}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.modal.sugar}: {effectiveNutrition.sugarG}
                  {t.menu.gramUnit}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.modal.sodium}: {effectiveNutrition.sodiumMg} {t.modal.mgUnit}
                </span>
                {effectiveNutrition.caffeineMg > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.modal.caffeine}: {effectiveNutrition.caffeineMg} {t.modal.mgUnit}
                    </span>
                  </>
                )}
              </div>

              {allergensText && (
                <div className="text-xs text-[#5C4D44]">
                  <span className="font-semibold text-[#231914]">{t.modal.allergens}</span>{' '}
                  <span>{allergensText}</span>
                </div>
              )}
            </div>
          )}

          {/* Sizes */}
          {item.sizes.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#231914]">{t.modal.sizeTitle}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {item.sizes.map((size) => {
                  const active = selectedSizeId === size.id;
                  return (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() => setSelectedSizeId(size.id)}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#9A5B25] bg-[#9A5B25]/10 text-[#231914]'
                          : 'border-[#E4DDD3] bg-[#FFFFFF] text-[#5C4D44] hover:border-[#231914]/30'
                      }`}
                    >
                      <span>{lang === 'ar' ? size.labelAr : size.labelEn}</span>
                      <span className="tabular-nums font-semibold">
                        {size.priceDelta > 0 ? `+${size.priceDelta} ${t.currency}` : '—'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add-ons */}
          {item.addons.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#231914]">{t.modal.addonsTitle}</div>
              <div className="space-y-2">
                {item.addons.map((addon) => {
                  const checked = selectedAddons.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        checked
                          ? 'border-[#9A5B25] bg-[#9A5B25]/10 text-[#231914]'
                          : 'border-[#E4DDD3] bg-[#FFFFFF] text-[#5C4D44] hover:border-[#231914]/30'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border ${
                            checked
                              ? 'bg-[#9A5B25] border-[#9A5B25] text-white'
                              : 'border-[#5C4D44]/40 bg-white'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <span>{lang === 'ar' ? addon.labelAr : addon.labelEn}</span>
                      </span>
                      <span className="tabular-nums font-semibold">
                        +{addon.priceDelta} {t.currency}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Kitchen Notes */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#231914]">
              {t.modal.notesTitle}
            </label>
            <textarea
              rows={2}
              maxLength={VALIDATION_LIMITS.NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.modal.notesPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#E4DDD3] text-sm text-[#231914] placeholder:text-[#5C4D44]/60 focus:outline-none focus:border-[#9A5B25]"
            />
          </div>
        </div>

        <div className="p-5 border-t border-[#E4DDD3] bg-[#F2EDE6] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-[#FFFFFF] border border-[#E4DDD3] rounded-lg px-2 py-1">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="p-1.5 text-[#231914] hover:text-[#9A5B25] cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-6 text-center text-sm font-semibold tabular-nums">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              className="p-1.5 text-[#231914] hover:text-[#9A5B25] cursor-pointer"
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className="flex-1 py-2.5 px-5 rounded-lg bg-[#231914] text-white text-sm font-semibold hover:bg-[#9A5B25] transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <span>{t.modal.addToBag}</span>
            <span className="tabular-nums font-mono text-xs opacity-90">
              ({unitPrice * quantity} {t.currency})
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
