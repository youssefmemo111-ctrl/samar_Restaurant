import { ArrowLeft, ArrowRight } from 'lucide-react';
import { GENERATED_IMAGES } from '../data/catalog';
import { TRANSLATIONS, type Language, type PageRoute } from '../i18n';

interface HomeHubSectionProps {
  lang: Language;
  onNavigate: (page: PageRoute) => void;
}

const WING_IMAGES: Record<string, string> = {
  menu: GENERATED_IMAGES.steak,
  shisha: GENERATED_IMAGES.shisha,
  music: GENERATED_IMAGES.music,
  games: GENERATED_IMAGES.games,
  'coffee-studio': GENERATED_IMAGES.latte,
  concierge: GENERATED_IMAGES.brunch,
};

export function HomeHubSection({ lang, onNavigate }: HomeHubSectionProps) {
  const t = TRANSLATIONS[lang];
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section className="py-14 lg:py-20 border-b border-[#E4DDD3]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-[#9A5B25]">{t.homeHub.kicker}</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#231914] text-balance">
            {t.homeHub.title}
          </h2>
          <p className="text-sm text-[#5C4D44] leading-relaxed">{t.homeHub.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {t.homeHub.wings.map((wing) => (
            <article
              key={wing.route}
              onClick={() => onNavigate(wing.route)}
              className="group cursor-pointer bg-[#FFFFFF] border border-[#E4DDD3] rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div>
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE3D8]">
                  <img
                    src={WING_IMAGES[wing.route]}
                    alt={wing.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <div className="text-xs text-[#9A5B25] font-medium">{wing.meta}</div>
                  <h3 className="text-lg font-bold text-[#231914]">{wing.title}</h3>
                  <p className="text-sm text-[#5C4D44] leading-relaxed">{wing.desc}</p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-[#E4DDD3]/70 flex items-center justify-between text-xs font-semibold text-[#231914] group-hover:text-[#9A5B25]">
                <span>{t.homeHub.explorePage}</span>
                <ArrowIcon className="w-4 h-4" />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
