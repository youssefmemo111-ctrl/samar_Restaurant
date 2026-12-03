import { ArrowLeft, ArrowRight, Leaf } from 'lucide-react';
import { GENERATED_IMAGES } from '../data/catalog';
import { TRANSLATIONS, type Language, type PageRoute } from '../i18n';

interface HeroSectionProps {
  lang: Language;
  onNavigate: (page: PageRoute) => void;
  healthMode: boolean;
  onToggleHealthMode: () => void;
  lowCalorieCount: number;
}

export function HeroSection({
  lang,
  onNavigate,
  healthMode,
  onToggleHealthMode,
  lowCalorieCount,
}: HeroSectionProps) {
  const t = TRANSLATIONS[lang];
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section id="top" className="border-b border-[#E4DDD3]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-12 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div className="pb-4 border-b border-[#E4DDD3] flex items-center justify-between text-xs font-medium text-[#5C4D44]">
                <span>{t.hero.openHours}</span>
              </div>

              <div className="space-y-4">
                <p className="text-xs font-semibold tracking-wide text-[#9A5B25]">
                  {t.hero.kicker}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold leading-[1.2] text-[#231914] text-balance">
                  {t.hero.title}
                </h1>
                <p className="text-base text-[#5C4D44] leading-relaxed max-w-xl">
                  {t.hero.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('menu')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#9A5B25] text-white text-sm font-semibold hover:bg-[#7F481A] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{t.hero.primaryCta}</span>
                  <ArrowIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('reserve')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#231914]/25 bg-[#F2EDE6] text-[#231914] text-sm font-semibold hover:border-[#231914] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{t.hero.secondaryCta}</span>
                </button>
              </div>

              {/* Homepage Health Mode Switch */}
              <div
                className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-150 ${
                  healthMode
                    ? 'border-[#2F6F4E]/50 bg-[#F4F9F6]'
                    : 'border-[#E4DDD3] bg-[#F2EDE6]/70'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#231914]">
                    <Leaf
                      className={`w-4 h-4 shrink-0 ${
                        healthMode ? 'text-[#2F6F4E]' : 'text-[#9A5B25]'
                      }`}
                    />
                    <span>{t.homeHealth.toggleTitle}</span>
                    <span aria-hidden="true" className="text-[#5C4D44]">
                      ·
                    </span>
                    <span className="font-medium text-[#5C4D44] tabular-nums">
                      {lowCalorieCount} {t.homeHealth.itemsSuffix}
                    </span>
                  </div>
                  <p className="text-xs text-[#5C4D44] leading-relaxed">
                    {t.homeHealth.toggleDesc}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={healthMode}
                  onClick={onToggleHealthMode}
                  className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center ${
                    healthMode
                      ? 'bg-[#2F6F4E] text-white border-[#2F6F4E]'
                      : 'bg-[#FFFFFF] text-[#231914] border-[#E4DDD3] hover:border-[#2F6F4E]'
                  }`}
                >
                  <span
                    className={`inline-flex w-8 h-4 rounded-full p-0.5 transition-colors ${
                      healthMode ? 'bg-white/25 justify-end' : 'bg-[#E4DDD3] justify-start'
                    }`}
                  >
                    <span
                      className={`w-3 h-3 rounded-full transition-transform ${
                        healthMode ? 'bg-white' : 'bg-[#5C4D44]'
                      }`}
                    />
                  </span>
                  <span>{healthMode ? t.homeHealth.toggleOn : t.homeHealth.toggleOff}</span>
                </button>
              </div>
            </div>
          </div>

          {/* 16:9 Architectural Hero Photography */}
          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] sm:min-h-[340px] lg:min-h-[420px] rounded-xl overflow-hidden bg-[#EAE3D8] border border-[#E4DDD3]">
              <img
                src={GENERATED_IMAGES.hero}
                alt={t.hero.kicker}
                referrerPolicy="no-referrer"
                className="w-full h-full lg:h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Highlights Strip below Hero Split */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mt-10 pt-8 border-t border-[#E4DDD3]">
          {t.hero.highlights.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="text-xs text-[#5C4D44]">{item.label}</div>
              <div className="text-sm sm:text-base font-semibold text-[#231914]">{item.value}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
