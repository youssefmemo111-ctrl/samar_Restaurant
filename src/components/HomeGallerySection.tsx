import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from 'lucide-react';
import { GENERATED_IMAGES } from '../data/catalog';
import { TRANSLATIONS, type Language, type PageRoute } from '../i18n';

interface HomeGallerySectionProps {
  lang: Language;
  onNavigate: (page: PageRoute) => void;
}

type GalleryFilter = 'all' | 'ambiance' | 'coffee' | 'dishes';

const SLIDE_IMAGES: Record<string, string> = {
  'evening-hall': GENERATED_IMAGES.galleryAmbiance,
  'espresso-bar': GENERATED_IMAGES.galleryCoffee,
  'woodfire-feast': GENERATED_IMAGES.galleryFeast,
  'sunlit-patio': GENERATED_IMAGES.patio,
  'latte-craft': GENERATED_IMAGES.latte,
  'ribeye-steak': GENERATED_IMAGES.steak,
  'oud-stage': GENERATED_IMAGES.music,
  'truffle-brunch': GENERATED_IMAGES.brunch,
  'shisha-terrace': GENERATED_IMAGES.shisha,
};

export function HomeGallerySection({ lang, onNavigate }: HomeGallerySectionProps) {
  const t = TRANSLATIONS[lang];
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const filteredSlides = useMemo(() => {
    if (filter === 'all') return t.homeGallery.slides;
    return t.homeGallery.slides.filter((s) => s.category === filter);
  }, [filter, t]);

  const safeIndex = activeIndex < filteredSlides.length ? activeIndex : 0;
  const activeSlide = filteredSlides[safeIndex] ?? filteredSlides[0];

  useEffect(() => {
    if (!isAutoPlaying || isHovered || filteredSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % filteredSlides.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, isHovered, filteredSlides.length]);

  const handleSelectFilter = (nextFilter: GalleryFilter) => {
    setFilter(nextFilter);
    setActiveIndex(0);
  };

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + filteredSlides.length) % filteredSlides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % filteredSlides.length);
  };

  const filterButtons: Array<{ id: GalleryFilter; label: string }> = [
    { id: 'all', label: t.homeGallery.filters.all },
    { id: 'ambiance', label: t.homeGallery.filters.ambiance },
    { id: 'coffee', label: t.homeGallery.filters.coffee },
    { id: 'dishes', label: t.homeGallery.filters.dishes },
  ];

  return (
    <section
      aria-label={t.homeGallery.title}
      className="py-14 lg:py-20 border-b border-[#E4DDD3] bg-[#F2EDE6]/45"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
        {/* Section Heading + Filter Segmented Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#9A5B25]">{t.homeGallery.kicker}</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#231914] text-balance">
              {t.homeGallery.title}
            </h2>
            <p className="text-sm text-[#5C4D44] leading-relaxed">{t.homeGallery.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#FFFFFF] rounded-lg border border-[#E4DDD3] w-fit shrink-0">
            {filterButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => handleSelectFilter(btn.id)}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === btn.id
                    ? 'bg-[#231914] text-white'
                    : 'text-[#5C4D44] hover:text-[#231914]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main 16:9 Carousel Stage */}
        {activeSlide && (
          <div
            className="space-y-4"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            <div
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  lang === 'ar' ? handleNext() : handlePrev();
                } else if (e.key === 'ArrowRight') {
                  lang === 'ar' ? handlePrev() : handleNext();
                }
              }}
              className="relative aspect-[16/10] sm:aspect-[16/9] lg:aspect-[21/10] w-full rounded-xl overflow-hidden border border-[#E4DDD3] bg-[#231914] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B25]"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide.id}
                  initial={{ opacity: 0, scale: 1.015 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className="absolute inset-0"
                >
                  <img
                    src={SLIDE_IMAGES[activeSlide.id]}
                    alt={activeSlide.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {/* Measured Contrast Scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15 pointer-events-none" />
                </motion.div>
              </AnimatePresence>

              {/* Top Controls Bar: Slide Counter & Autoplay Toggle */}
              <div className="absolute top-4 inset-x-4 sm:top-6 sm:inset-x-6 flex items-center justify-between gap-4 z-10">
                <div className="text-xs font-mono tabular-nums text-[#FAF8F5]/90 bg-black/45 backdrop-blur-sm px-3 py-1.5 rounded-md border border-white/15">
                  {String(safeIndex + 1).padStart(2, '0')} /{' '}
                  {String(filteredSlides.length).padStart(2, '0')}
                </div>

                <button
                  type="button"
                  onClick={() => setIsAutoPlaying((prev) => !prev)}
                  aria-label={isAutoPlaying ? t.homeGallery.pauseAuto : t.homeGallery.playAuto}
                  className="w-10 h-10 rounded-lg bg-black/45 backdrop-blur-sm border border-white/15 text-[#FAF8F5] hover:bg-[#9A5B25] hover:border-[#9A5B25] transition-colors flex items-center justify-center cursor-pointer"
                >
                  {isAutoPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
              </div>

              {/* Left / Right Navigation Arrows (44px+ Touch Target) */}
              {filteredSlides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={lang === 'ar' ? handleNext : handlePrev}
                    aria-label={t.homeGallery.prevSlide}
                    className="hidden sm:flex absolute start-5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-lg bg-black/45 backdrop-blur-sm border border-white/20 text-[#FAF8F5] hover:bg-[#9A5B25] hover:border-[#9A5B25] transition-colors items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={lang === 'ar' ? handlePrev : handleNext}
                    aria-label={t.homeGallery.nextSlide}
                    className="hidden sm:flex absolute end-5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-lg bg-black/45 backdrop-blur-sm border border-white/20 text-[#FAF8F5] hover:bg-[#9A5B25] hover:border-[#9A5B25] transition-colors items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {/* Bottom Editorial Caption Overlay */}
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="text-xs font-medium text-[#E4DDD3] flex flex-wrap items-center gap-2">
                    <span className="text-[#D89B62] font-semibold">{activeSlide.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeSlide.meta}</span>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-[#FAF8F5] text-balance">
                    {activeSlide.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#FAF8F5]/85 leading-relaxed line-clamp-2">
                    {activeSlide.desc}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="flex sm:hidden items-center gap-2">
                    <button
                      type="button"
                      onClick={lang === 'ar' ? handleNext : handlePrev}
                      aria-label={t.homeGallery.prevSlide}
                      className="w-11 h-11 rounded-lg bg-black/55 border border-white/20 text-[#FAF8F5] flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={lang === 'ar' ? handlePrev : handleNext}
                      aria-label={t.homeGallery.nextSlide}
                      className="w-11 h-11 rounded-lg bg-black/55 border border-white/20 text-[#FAF8F5] flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(activeSlide.route as PageRoute)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9A5B25] text-white text-xs font-semibold hover:bg-[#7F481A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Thumbnail Strip */}
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
              {filteredSlides.map((slide, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={slide.title}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`group text-start rounded-lg overflow-hidden border transition-all cursor-pointer bg-[#EAE3D8] ${
                      isSelected
                        ? 'border-[#9A5B25] ring-2 ring-[#9A5B25]/40'
                        : 'border-[#E4DDD3] opacity-75 hover:opacity-100 hover:border-[#9A5B25]/60'
                    }`}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden">
                      <img
                        src={SLIDE_IMAGES[slide.id]}
                        alt={slide.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.04]"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
