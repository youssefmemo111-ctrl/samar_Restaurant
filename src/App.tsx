import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import type { MenuItem } from './data/catalog';
import { TRANSLATIONS, type Language, type PageRoute } from './i18n';
import { CartProvider, useCart } from './context/CartContext';
import { FirebaseProvider } from './context/FirebaseContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { PageSubNav } from './components/PageSubNav';
import { HeroSection } from './components/HeroSection';
import { HomeHubSection } from './components/HomeHubSection';
import { SmartConcierge } from './components/SmartConcierge';
import { MenuSection } from './components/MenuSection';
import { CustomizeItemModal } from './components/CustomizeItemModal';
import { CoffeeStudio } from './components/CoffeeStudio';
import { ShishaPage } from './components/ShishaPage';
import { LiveMusicPage } from './components/LiveMusicPage';
import { GamesPage } from './components/GamesPage';
import { ReservationSection } from './components/ReservationSection';
import { CartDrawer } from './components/CartDrawer';
import { MyActivityPage } from './components/MyActivityPage';

const VALID_ROUTES: PageRoute[] = [
  'home',
  'menu',
  'coffee-studio',
  'concierge',
  'shisha',
  'music',
  'games',
  'reserve',
  'activity',
];

function parseHashRoute(): PageRoute {
  const raw = window.location.hash.replace(/^#\/?/, '') as PageRoute;
  return VALID_ROUTES.includes(raw) ? raw : 'home';
}

function RestaurantAppContent() {
  const [lang, setLang] = useState<Language>('ar');
  const [currentPage, setCurrentPage] = useState<PageRoute>(parseHashRoute);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const { toastMessage } = useCart();

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const onHashChange = () => {
      setCurrentPage(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = (page: PageRoute) => {
    setCurrentPage(page);
    window.location.hash = page === 'home' ? '#/' : `#/${page}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleLanguage = () => {
    setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#231914]">
      <Header lang={lang} currentPage={currentPage} onNavigate={navigateTo} />

      <main className="flex-1">
        <PageSubNav
          lang={lang}
          currentPage={currentPage}
          onNavigate={navigateTo}
          onToggleLang={toggleLanguage}
        />

        {currentPage === 'home' && (
          <>
            <HeroSection lang={lang} onNavigate={navigateTo} />
            <HomeHubSection lang={lang} onNavigate={navigateTo} />
          </>
        )}

        {currentPage === 'menu' && (
          <MenuSection lang={lang} onSelectItem={setSelectedItem} />
        )}

        {currentPage === 'coffee-studio' && <CoffeeStudio lang={lang} />}

        {currentPage === 'concierge' && <SmartConcierge lang={lang} />}

        {currentPage === 'shisha' && (
          <ShishaPage lang={lang} onNavigate={navigateTo} />
        )}

        {currentPage === 'music' && (
          <LiveMusicPage lang={lang} onNavigate={navigateTo} />
        )}

        {currentPage === 'games' && <GamesPage lang={lang} />}

        {currentPage === 'reserve' && <ReservationSection lang={lang} />}

        {currentPage === 'activity' && <MyActivityPage lang={lang} />}
      </main>

      <footer className="bg-[#231914] text-[#FAF8F5] py-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="font-display text-lg font-bold">{t.brandName}</div>
            <p className="text-xs text-[#E4DDD3]/80">{t.footer.tagline}</p>
            <p className="text-xs text-[#E4DDD3]/70">{t.footer.address}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#E4DDD3]/85">
            <button
              type="button"
              onClick={() => navigateTo('shisha')}
              className="hover:text-white cursor-pointer"
            >
              {t.nav.shisha}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('music')}
              className="hover:text-white cursor-pointer"
            >
              {t.nav.music}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('games')}
              className="hover:text-white cursor-pointer"
            >
              {t.nav.games}
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/20 hover:border-white/50 transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t.switchLang}</span>
            </button>
            <span>{t.footer.rights}</span>
          </div>
        </div>
      </footer>

      <CustomizeItemModal
        item={selectedItem}
        lang={lang}
        onClose={() => setSelectedItem(null)}
      />
      <CartDrawer lang={lang} />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-50 px-5 py-2.5 rounded-lg bg-[#231914] text-[#FAF8F5] text-xs font-semibold shadow-lg border border-white/10"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <CartProvider>
          <RestaurantAppContent />
        </CartProvider>
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
