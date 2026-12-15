import React, { useState } from 'react';
import {
  BookOpen,
  BookMarked,
  Download,
  FilePlus2,
  Heart,
  Home,
  Info,
  Layers,
  Menu,
  MessageSquarePlus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { AppRoute } from '../types';
import { BrandLogo } from './BrandLogo';

interface BookNavigationProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  isOnline: boolean;
  hasContinueReading: boolean;
  pendingOutboxCount: number;
  favouritesCount: number;
}

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.ReactNode;
}

export const BookNavigation: React.FC<BookNavigationProps> = ({
  currentRoute,
  onNavigate,
  isOnline,
  hasContinueReading,
  pendingOutboxCount,
  favouritesCount,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems: NavItem[] = [
    { id: 'home', label: 'முகப்பு', icon: <Home className="w-4 h-4" /> },
    { id: 'collections', label: 'பாடல் தொகுப்புகள்', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'categories', label: 'கடவுள் வாரியான பாடல்கள்', icon: <Layers className="w-4 h-4" /> },
    { id: 'all-songs', label: 'அனைத்து பாடல்கள்', icon: <Search className="w-4 h-4" /> },
    {
      id: 'favourites',
      label: `எனக்குப் பிடித்தவை${favouritesCount > 0 ? ` (${favouritesCount})` : ''}`,
      icon: <Heart className="w-4 h-4" />,
    },
    { id: 'continue', label: 'புத்தகத்தைத் தொடர', icon: <BookMarked className="w-4 h-4" /> },
    { id: 'contribute', label: 'புதிய பாடல்களைச் சேர்க்க', icon: <FilePlus2 className="w-4 h-4" /> },
    { id: 'suggest', label: 'பாடலைப் பரிந்துரைக்க', icon: <MessageSquarePlus className="w-4 h-4" /> },
    { id: 'offline', label: 'ஆஃப்லைன் புத்தகம்', icon: <Download className="w-4 h-4" /> },
    { id: 'settings', label: 'அமைப்புகள் (நினைவூட்டல்)', icon: <Settings className="w-4 h-4" /> },
    { id: 'about', label: 'எங்களைப் பற்றி', icon: <Info className="w-4 h-4" /> },
  ];

  const handleNav = (route: AppRoute) => {
    onNavigate(route);
    setMenuOpen(false);
  };

  return (
    <>
      {/* Offline Status Banner */}
      {!isOnline && (
        <div
          role="status"
          className="no-print bg-[#5B1A18] text-[#F8E7BD] border-b border-[#D9AF5B] px-4 py-2 text-center text-sm font-medium flex items-center justify-center gap-2"
        >
          <WifiOff className="w-4 h-4 shrink-0 text-[#F8D878]" />
          <span>இணைய இணைப்பு இல்லை – ஆஃப்லைன் புத்தகத்தில் படிக்கலாம்.</span>
        </div>
      )}

      {/* Traditional Book Header Bar */}
      <header className="no-print sticky top-0 z-40 bg-[#FBF6EC]/95 backdrop-blur border-b-2 border-[#C6922C]/50 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="text-left focus:outline-none focus:ring-2 focus:ring-[#C6922C] rounded-lg p-1"
            aria-label="முகப்பு செல்ல"
          >
            <BrandLogo size="sm" />
          </button>

          {/* Desktop Quick Links (shown on wide screens; all 10 full Tamil links always accessible in பொருளடக்கம் drawer) */}
          <nav className="hidden 2xl:flex items-center gap-0.5 whitespace-nowrap" aria-label="முதன்மை வழிசெலுத்தல்">
            {navItems.slice(0, 6).map((item) => {
              const active = currentRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                    active
                      ? 'bg-[#5B1A18] text-[#F8E7BD] shadow-sm'
                      : 'text-[#4A2518] hover:bg-[#EFE2C6]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Status & Menu Button */}
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 ${
                isOnline
                  ? 'bg-[#F3ECE0] text-[#3B5E2B] border-[#9BB68A]'
                  : 'bg-[#5B1A18] text-[#F8E7BD] border-[#D9AF5B]'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5 shrink-0" /> : <WifiOff className="w-3.5 h-3.5 shrink-0" />}
              <span>{isOnline ? 'இணையம் உள்ளது' : 'ஆஃப்லைன்'}</span>
            </span>

            {hasContinueReading && currentRoute !== 'reader' && (
              <button
                type="button"
                onClick={() => handleNav('continue')}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C6922C] text-white hover:bg-[#A6781E] text-xs font-semibold shadow-sm whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>தொடர்க</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleNav('settings')}
              className={`p-2 rounded-lg border transition-colors shrink-0 ${
                currentRoute === 'settings'
                  ? 'bg-[#5B1A18] text-[#F8E7BD] border-[#5B1A18]'
                  : 'border-[#C6922C]/70 bg-[#FDF9F0] hover:bg-[#F3E6CA] text-[#5B1A18]'
              }`}
              aria-label="அமைப்புகள் (நினைவூட்டல் நேரம்)"
              title="அமைப்புகள் (நினைவூட்டல் நேரம்)"
            >
              <Settings className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#C6922C]/70 bg-[#FDF9F0] hover:bg-[#F3E6CA] text-[#5B1A18] font-medium text-sm whitespace-nowrap shrink-0"
              aria-label="பொருளடக்கம் திறக்க"
            >
              <Menu className="w-5 h-5" />
              <span className="hidden sm:inline">பொருளடக்கம்</span>
              {pendingOutboxCount > 0 && (
                <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-[#5B1A18] text-[#F8E7BD]">
                  {pendingOutboxCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Slide-out Book Index Drawer (All 10 Required Sections + Admin) */}
      {menuOpen && (
        <div className="no-print fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative w-full max-w-sm bg-[#FDF9F0] border-l-2 border-[#C6922C] h-full overflow-y-auto shadow-2xl flex flex-col">
            <div className="p-4 bg-[#5B1A18] text-[#F8E7BD] flex items-center justify-between border-b-2 border-[#D9AF5B]">
              <div>
                <h2 className="font-tamil-serif text-lg font-bold">பொருளடக்கம்</h2>
                <p className="text-xs text-[#E7CFA0]">Sri Bhakti – டிஜிட்டல் புத்தகம்</p>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="p-2 rounded-lg hover:bg-white/10 text-[#F8E7BD]"
                aria-label="மூடு"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 space-y-1.5 flex-1">
              {navItems.map((item) => {
                const active = currentRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left font-medium transition-all ${
                      active
                        ? 'bg-[#5B1A18] text-[#F8E7BD] shadow-sm'
                        : 'text-[#3A1E14] hover:bg-[#F3E6CA] border border-transparent hover:border-[#C6922C]/40'
                    }`}
                  >
                    <span className={active ? 'text-[#F8D878]' : 'text-[#8C4A27]'}>
                      {item.icon}
                    </span>
                    <span className="text-sm sm:text-base">{item.label}</span>
                  </button>
                );
              })}

              <div className="pt-4 mt-4 border-t border-[#C6922C]/40">
                <button
                  type="button"
                  onClick={() => handleNav('admin')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left font-medium transition-all ${
                    currentRoute === 'admin'
                      ? 'bg-[#3A1E14] text-[#F8E7BD]'
                      : 'text-[#6E4E3A] hover:bg-[#F3E6CA]'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-[#C6922C]" />
                  <span className="text-sm">நிர்வாகி பகுதி (Admin)</span>
                </button>
              </div>
            </div>

            <div className="p-4 border-t border-[#C6922C]/40 bg-[#F4EAD5]/60 text-xs text-[#6E4E3A] text-center">
              Sri Bhakti • பாரம்பரிய தமிழ் பக்திப் பாடல்கள்
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Bottom Quick Bar */}
      {currentRoute !== 'reader' && (
        <nav
          aria-label="மொபைல் விரைவுப் பட்டி"
          className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FDF9F0]/95 backdrop-blur border-t-2 border-[#C6922C]/60 flex justify-around py-1.5 px-1 shadow-[0_-4px_16px_rgba(58,30,20,0.08)]"
        >
          {[
            { id: 'home' as AppRoute, label: 'முகப்பு', icon: <Home className="w-5 h-5" /> },
            { id: 'categories' as AppRoute, label: 'தெய்வங்கள்', icon: <Layers className="w-5 h-5" /> },
            { id: 'all-songs' as AppRoute, label: 'தேடல்', icon: <Search className="w-5 h-5" /> },
            { id: 'favourites' as AppRoute, label: 'பிடித்தவை', icon: <Heart className="w-5 h-5" /> },
            { id: 'offline' as AppRoute, label: 'ஆஃப்லைன்', icon: <Download className="w-5 h-5" /> },
          ].map((tab) => {
            const active = currentRoute === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleNav(tab.id)}
                className={`flex flex-col items-center justify-center px-2 py-1 rounded-lg text-[11px] font-medium ${
                  active ? 'text-[#5B1A18] font-bold bg-[#F3E6CA]' : 'text-[#6E4E3A]'
                }`}
              >
                {tab.icon}
                <span className="mt-0.5">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
};
