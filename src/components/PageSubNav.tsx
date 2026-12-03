import { Globe } from 'lucide-react';
import { TRANSLATIONS, type Language, type PageRoute } from '../i18n';

interface PageSubNavProps {
  lang: Language;
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  onToggleLang: () => void;
}

export function PageSubNav({ lang, currentPage, onNavigate, onToggleLang }: PageSubNavProps) {
  const t = TRANSLATIONS[lang];

  const allPages: Array<{ route: PageRoute; label: string }> = [
    { route: 'home', label: t.nav.home },
    { route: 'menu', label: t.nav.menu },
    { route: 'coffee-studio', label: t.nav.studio },
    { route: 'concierge', label: t.nav.concierge },
    { route: 'shisha', label: t.nav.shisha },
    { route: 'music', label: t.nav.music },
    { route: 'games', label: t.nav.games },
    { route: 'reserve', label: t.nav.reserve },
    { route: 'activity', label: t.nav.activity },
  ];

  return (
    <div className="bg-[#F2EDE6]/75 border-b border-[#E4DDD3]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {allPages.map((p) => {
            const active = currentPage === p.route;
            return (
              <button
                key={p.route}
                type="button"
                onClick={() => onNavigate(p.route)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#231914] text-[#FAF8F5]'
                    : 'text-[#5C4D44] hover:text-[#231914] hover:bg-[#FAF8F5]/70'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleLang}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E4DDD3] bg-[#FAF8F5] text-xs font-semibold text-[#231914] hover:border-[#9A5B25] hover:text-[#9A5B25] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{t.switchLang}</span>
        </button>
      </div>
    </div>
  );
}
