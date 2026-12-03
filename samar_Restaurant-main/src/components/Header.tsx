import { ShoppingBag } from 'lucide-react';
import { TRANSLATIONS, type Language, type PageRoute } from '../i18n';
import { useCart } from '../context/CartContext';

interface HeaderProps {
  lang: Language;
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
}

export function Header({ lang, currentPage, onNavigate }: HeaderProps) {
  const t = TRANSLATIONS[lang];
  const { totalCount, setIsDrawerOpen } = useCart();

  const primaryLinks: Array<{ page: PageRoute; label: string }> = [
    { page: 'menu', label: t.nav.menu },
    { page: 'shisha', label: t.nav.shisha },
    { page: 'music', label: t.nav.music },
    { page: 'games', label: t.nav.games },
    { page: 'reserve', label: t.nav.reserve },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#E4DDD3]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display text-xl font-bold tracking-tight text-[#231914] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9A5B25]"
        >
          {t.brandName}
        </button>

        {/* Zone 2: 5 concise single-line page navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C4D44]">
          {primaryLinks.map((link) => {
            const active = currentPage === link.page;
            return (
              <button
                key={link.page}
                type="button"
                onClick={() => onNavigate(link.page)}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer hover:text-[#231914] hover:underline underline-offset-4 ${
                  active ? 'text-[#9A5B25] font-semibold underline underline-offset-4' : ''
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#231914] text-[#FAF8F5] text-sm font-medium hover:bg-[#9A5B25] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A5B25]"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>{t.cartButton}</span>
            <span className="tabular-nums font-mono text-xs opacity-90">({totalCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
