import { useMemo } from 'react';
import { ArrowLeft, ArrowRight, Leaf, Plus } from 'lucide-react';
import { MENU_ITEMS, type MenuItem } from '../data/catalog';
import { TRANSLATIONS, type Language, type PageRoute } from '../i18n';
import { LOW_CALORIE_THRESHOLD_KCAL, type MenuNutritionRecord } from '../lib/menuNutrition';
import { MenuArtwork } from './MenuArtwork';

interface HomeHealthSpotlightProps {
  lang: Language;
  nutritionById: Record<string, MenuNutritionRecord>;
  onSelectItem: (item: MenuItem) => void;
  onNavigate: (page: PageRoute) => void;
}

export function HomeHealthSpotlight({
  lang,
  nutritionById,
  onSelectItem,
  onNavigate,
}: HomeHealthSpotlightProps) {
  const t = TRANSLATIONS[lang];
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const lowCalorieItems = useMemo(() => {
    return MENU_ITEMS.filter((item) => {
      const nut = nutritionById[item.id];
      const cal = nut?.calories ?? item.calories;
      return nut?.isLowCalorie || cal <= LOW_CALORIE_THRESHOLD_KCAL;
    }).sort((a, b) => {
      const calA = nutritionById[a.id]?.calories ?? a.calories;
      const calB = nutritionById[b.id]?.calories ?? b.calories;
      return calA - calB;
    });
  }, [nutritionById]);

  if (lowCalorieItems.length === 0) return null;

  return (
    <section className="py-12 lg:py-16 bg-[#F4F9F6] border-b border-[#D5E6DC]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F6F4E]">
              <Leaf className="w-3.5 h-3.5" />
              <span>{t.homeHealth.spotlightKicker}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#231914] text-balance">
              {t.homeHealth.spotlightTitle}
            </h2>
            <p className="text-sm text-[#5C4D44] leading-relaxed">
              {t.homeHealth.spotlightSubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2F6F4E] text-white text-xs font-semibold hover:bg-[#24573D] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
          >
            <span>{t.homeHealth.browseFullMenu}</span>
            <ArrowIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {lowCalorieItems.map((item) => {
            const nut = nutritionById[item.id];
            const calories = nut?.calories ?? item.calories;
            const title = lang === 'ar' ? item.nameAr : item.nameEn;
            const desc = lang === 'ar' ? item.descAr : item.descEn;

            return (
              <article
                key={item.id}
                className="group flex flex-col justify-between bg-[#FFFFFF] border border-[#2F6F4E]/35 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <MenuArtwork
                    imageUrl={item.imageUrl}
                    motif={item.motif}
                    alt={title}
                    label={title}
                  />
                  <div className="p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-semibold text-[#2F6F4E]">
                        {t.menu.lowCaloriePick}
                      </span>
                      <span aria-hidden="true" className="text-[#5C4D44]">
                        ·
                      </span>
                      <span className="font-bold text-[#231914] tabular-nums">
                        {calories} {t.menu.kcal}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-[#231914] leading-snug">{title}</h3>
                    <p className="text-sm text-[#5C4D44] leading-relaxed line-clamp-2">{desc}</p>

                    {nut && (
                      <div className="pt-2 border-t border-[#E4DDD3]/70 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C4D44] tabular-nums">
                        <span>
                          {t.menu.proteinShort}: <strong className="text-[#231914]">{nut.proteinG}{t.menu.gramUnit}</strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {t.menu.carbsShort}: <strong className="text-[#231914]">{nut.carbsG}{t.menu.gramUnit}</strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {t.menu.fatShort}: <strong className="text-[#231914]">{nut.fatG}{t.menu.gramUnit}</strong>
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[#E4DDD3]/70 flex items-center justify-between gap-4">
                  <div className="text-base font-bold text-[#231914] tabular-nums">
                    {item.price}{' '}
                    <span className="text-xs font-medium text-[#5C4D44]">{t.currency}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F4F9F6] border border-[#2F6F4E]/40 text-xs font-semibold text-[#2F6F4E] hover:bg-[#2F6F4E] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.menu.customizeBtn}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
