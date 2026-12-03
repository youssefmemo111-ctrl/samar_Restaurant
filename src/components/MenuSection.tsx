import { useMemo, useState } from 'react';
import { Leaf, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { MENU_ITEMS, type DietaryTag, type MenuCategory, type MenuItem } from '../data/catalog';
import { TRANSLATIONS, type Language } from '../i18n';
import { LOW_CALORIE_THRESHOLD_KCAL, type MenuNutritionRecord } from '../lib/menuNutrition';
import { MenuArtwork } from './MenuArtwork';

interface MenuSectionProps {
  lang: Language;
  onSelectItem: (item: MenuItem) => void;
  healthMode: boolean;
  onToggleHealthMode: () => void;
  nutritionById: Record<string, MenuNutritionRecord>;
}

export function MenuSection({
  lang,
  onSelectItem,
  healthMode,
  onToggleHealthMode,
  nutritionById,
}: MenuSectionProps) {
  const t = TRANSLATIONS[lang];
  const [selectedCategory, setSelectedCategory] = useState<'all' | MenuCategory>('all');
  const [selectedDietary, setSelectedDietary] = useState<'all' | DietaryTag>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const categories: Array<'all' | MenuCategory> = ['all', 'mains', 'brunch', 'coffee', 'cold', 'desserts'];
  const dietaryFilters: Array<'all' | DietaryTag> = ['all', 'signature', 'vegan', 'gluten-free', 'caffeine-free'];

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = MENU_ITEMS.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (selectedDietary !== 'all' && !item.dietary.includes(selectedDietary)) return false;
      if (q) {
        const hay = `${item.nameAr} ${item.nameEn} ${item.descAr} ${item.descEn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!healthMode) return list;

    return [...list].sort((a, b) => {
      const nutA = nutritionById[a.id];
      const nutB = nutritionById[b.id];
      const calA = nutA?.calories ?? a.calories;
      const calB = nutB?.calories ?? b.calories;
      const lowA = Boolean(nutA?.isLowCalorie || calA <= LOW_CALORIE_THRESHOLD_KCAL);
      const lowB = Boolean(nutB?.isLowCalorie || calB <= LOW_CALORIE_THRESHOLD_KCAL);
      if (lowA !== lowB) return lowA ? -1 : 1;
      return calA - calB;
    });
  }, [selectedCategory, selectedDietary, searchQuery, healthMode, nutritionById]);

  return (
    <section id="menu" className="py-14 lg:py-20 border-b border-[#E4DDD3]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#9A5B25]">{t.menu.kicker}</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#231914] text-balance">
              {t.menu.title}
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            <button
              type="button"
              role="switch"
              aria-checked={healthMode}
              onClick={onToggleHealthMode}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                healthMode
                  ? 'bg-[#2F6F4E] text-white border-[#2F6F4E]'
                  : 'bg-[#FAF8F5] text-[#231914] border-[#E4DDD3] hover:border-[#2F6F4E]'
              }`}
            >
              <Leaf className="w-3.5 h-3.5 shrink-0" />
              <span>{t.menu.healthModeBtn}</span>
            </button>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#5C4D44] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.menu.searchPlaceholder}
                className="w-full ps-10 pe-4 py-2.5 rounded-lg bg-[#F2EDE6] border border-[#E4DDD3] text-sm text-[#231914] placeholder:text-[#5C4D44]/70 focus:outline-none focus:border-[#9A5B25]"
              />
            </div>
          </div>
        </div>

        {/* Category Tabs & Dietary Filter Strip */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F2EDE6] rounded-lg border border-[#E4DDD3] w-fit">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#231914] text-[#FAF8F5]'
                      : 'text-[#5C4D44] hover:text-[#231914]'
                  }`}
                >
                  {t.menu.categories[cat]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#5C4D44] shrink-0" />
            {dietaryFilters.map((tag) => {
              const active = selectedDietary === tag;
              const label =
                tag === 'all'
                  ? t.menu.categories.all
                  : t.menu.dietaryLabels[tag];
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedDietary(tag)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#9A5B25] bg-[#9A5B25]/10 text-[#9A5B25]'
                      : 'border-[#E4DDD3] bg-[#FAF8F5] text-[#5C4D44] hover:border-[#231914]/40'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {healthMode && (
          <div className="rounded-xl border border-[#2F6F4E]/35 bg-[#F4F9F6] px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-[#2F6F4E]">
            <Leaf className="w-4 h-4 shrink-0" />
            <span>{t.menu.healthModeActiveNote}</span>
          </div>
        )}

        {/* 3-Column Product Grid */}
        {filteredItems.length === 0 ? (
          <div className="bg-[#F2EDE6] border border-[#E4DDD3] rounded-xl p-10 text-center space-y-4">
            <p className="text-sm text-[#5C4D44]">{t.menu.emptySearch}</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedDietary('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] transition-colors cursor-pointer"
            >
              {t.menu.resetFilters}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredItems.map((item) => {
              const nut = nutritionById[item.id];
              const calories = nut?.calories ?? item.calories;
              const isLowCalorie = Boolean(
                nut?.isLowCalorie || calories <= LOW_CALORIE_THRESHOLD_KCAL
              );
              const highlighted = healthMode && isLowCalorie;
              const dimmed = healthMode && !isLowCalorie;

              const title = lang === 'ar' ? item.nameAr : item.nameEn;
              const desc = lang === 'ar' ? item.descAr : item.descEn;
              const categoryText = t.menu.categories[item.category];
              const dietaryText = item.dietary
                .slice(0, 2)
                .map((d) => t.menu.dietaryLabels[d])
                .join(' · ');

              return (
                <article
                  key={item.id}
                  className={`group flex flex-col justify-between rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 border ${
                    highlighted
                      ? 'bg-[#F7FBF8] border-[#2F6F4E] ring-1 ring-[#2F6F4E]/20'
                      : dimmed
                      ? 'bg-[#FFFFFF] border-[#E4DDD3] opacity-60 hover:opacity-100'
                      : 'bg-[#FFFFFF] border-[#E4DDD3]'
                  }`}
                >
                  <div>
                    <MenuArtwork
                      imageUrl={item.imageUrl}
                      motif={item.motif}
                      alt={title}
                      label={title}
                    />
                    <div className="p-5 space-y-2.5">
                      {/* Zero-Pill Metadata */}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5C4D44]">
                        {highlighted && (
                          <>
                            <span className="inline-flex items-center gap-1 font-semibold text-[#2F6F4E]">
                              <Leaf className="w-3 h-3" />
                              <span>{t.menu.lowCaloriePick}</span>
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span>{categoryText}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums font-medium text-[#231914]">
                          {calories} {t.menu.kcal}
                        </span>
                        {dietaryText && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#9A5B25] font-medium">{dietaryText}</span>
                          </>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-[#231914] leading-snug">{title}</h3>
                      <p className="text-sm text-[#5C4D44] leading-relaxed line-clamp-2">{desc}</p>

                      {nut && (
                        <div className="pt-2.5 border-t border-[#E4DDD3]/70 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C4D44] tabular-nums">
                          <span>
                            {t.menu.proteinShort}:{' '}
                            <strong className="text-[#231914]">
                              {nut.proteinG}
                              {t.menu.gramUnit}
                            </strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {t.menu.carbsShort}:{' '}
                            <strong className="text-[#231914]">
                              {nut.carbsG}
                              {t.menu.gramUnit}
                            </strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {t.menu.fatShort}:{' '}
                            <strong className="text-[#231914]">
                              {nut.fatG}
                              {t.menu.gramUnit}
                            </strong>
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
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        highlighted
                          ? 'bg-[#2F6F4E] border-[#2F6F4E] text-white hover:bg-[#24573D]'
                          : 'bg-[#F2EDE6] border-[#E4DDD3] text-[#231914] hover:bg-[#231914] hover:text-white hover:border-[#231914]'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.menu.customizeBtn}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
