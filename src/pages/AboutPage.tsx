import React from 'react';
import {
  BookOpen,
  ExternalLink,
  Globe,
  Heart,
  Landmark,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import type { AppRoute } from '../types';
import { BrandLogo, TempleDivider } from '../components/BrandLogo';

export const AboutPage: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({
  onNavigate,
}) => {
  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-6 pb-24 md:pb-12">
      <div className="book-paper-surface rounded-3xl p-6 sm:p-9 border border-[#C6922C]/60 space-y-6">
        <div className="flex flex-col items-center text-center">
          <BrandLogo size="lg" />
          <h1 className="font-tamil-serif text-2xl sm:text-3xl font-bold text-[#5B1A18] mt-4">
            எங்களைப் பற்றி
          </h1>
          <p className="text-sm sm:text-base font-semibold text-[#8C4A27] mt-1">
            அனைத்து பக்தர்களுக்கான பாரம்பரிய தமிழ் பக்திப் பாடல்கள் டிஜிட்டல் நூல்
          </p>
        </div>

        <TempleDivider />

        <div className="space-y-4 text-sm sm:text-base text-[#3A1E14] leading-relaxed">
          <p>
            <strong>Sri Bhakti</strong> என்பது பாரம்பரிய தமிழ் பக்திப் பாடல்கள் மற்றும் பஜனைப்
            பாடல்களைப் பெரியவர்கள் முதல் இளைய தலைமுறையினர் வரை அனைவரும் எளிமையாகவும் பக்தியுடனும்
            படிப்பதற்காக உருவாக்கப்பட்ட பொதுவான டிஜிட்டல் பக்திப் புத்தகமாகும்.
          </p>
          <p>
            விநாயகர், அம்மன், ஐயப்பன், சிவன், முருகன், பெருமாள் உள்ளிட்ட அனைத்து தெய்வ வாரியான
            பஜனைப் பாடல்களும் அச்சிடப்பட்ட புத்தகத்தைப் போலத் தெளிவான தமிழ் எழுத்துருக்களுடன்
            இதில் இலவசமாக வழங்கப்படுகின்றன.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/50">
            <div className="flex items-center gap-2 font-bold text-[#5B1A18] mb-1.5">
              <BookOpen className="w-5 h-5 text-[#C6922C]" />
              <span>உண்மையான புத்தக அனுபவம்</span>
            </div>
            <p className="text-xs sm:text-sm text-[#6E4E3A]">
              கணினியில் இரு பக்கப் புத்தகமாகவும், அலைபேசியில் ஒரு பக்கப் புத்தகமாகவும் பக்கங்களைப் புரட்டிப் படிக்கலாம். எழுத்து அளவை எளிதாகக் கூட்டவோ குறைக்கவோ முடியும்.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/50">
            <div className="flex items-center gap-2 font-bold text-[#5B1A18] mb-1.5">
              <WifiOff className="w-5 h-5 text-[#C6922C]" />
              <span>இணையமில்லா ஆஃப்லைன் வசதி</span>
            </div>
            <p className="text-xs sm:text-sm text-[#6E4E3A]">
              முதல் முறை பாடல்களைப் பதிவிறக்கிய பிறகு, கோவில் மற்றும் பஜனைக் கூடங்களில் இணைய இணைப்பு இல்லாதபோதும் முழுமையாகப் பயன்படுத்தலாம்.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/50">
            <div className="flex items-center gap-2 font-bold text-[#5B1A18] mb-1.5">
              <Heart className="w-5 h-5 text-[#8B1E24]" />
              <span>அனைவரும் பங்களிக்கலாம்</span>
            </div>
            <p className="text-xs sm:text-sm text-[#6E4E3A]">
              உள்நுழைவு எதுவுமின்றி புதிய பாடல்களைத் தட்டச்சு செய்தோ கோப்பாகப் பதிவேற்றியோ சமர்ப்பிக்கலாம். நிர்வாகச் சரிபார்ப்புக்குப் பிறகு வெளியிடப்படும்.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/50">
            <div className="flex items-center gap-2 font-bold text-[#5B1A18] mb-1.5">
              <Smartphone className="w-5 h-5 text-[#3B5E2B]" />
              <span>எளிய வாட்ஸ்அப் & அச்சு வசதி</span>
            </div>
            <p className="text-xs sm:text-sm text-[#6E4E3A]">
              பிடித்த பாடல்களைப் புத்தகக்குறியிட்டு வைக்கலாம், செயலியை நண்பர்களுடன் பகிரலாம் மற்றும் அச்சிடலாம்.
            </p>
          </div>
        </div>

        {/* Arakkattalai & Digital Partner Credits */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 sm:p-5 rounded-2xl bg-[#F4EAD5]/70 border border-[#C6922C]/60 flex items-start gap-3.5">
            <img
              src="/trust-logo.png"
              alt="சங்கன்திரடு தேவர் சமுதாய அறக்கட்டளை சின்னம்"
              className="w-12 h-12 rounded-full bg-[#FBF6EC] object-contain border border-[#C6922C] shrink-0"
            />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8C4A27] mb-0.5">
                <Landmark className="w-3.5 h-3.5" />
                <span>பாடல் தொகுப்பு & வெளியீடு</span>
              </div>
              <h2 className="font-tamil-serif font-bold text-[#5B1A18] text-sm sm:text-base">
                சங்கன்திரடு தேவர் சமுதாய அறக்கட்டளை
              </h2>
              <p className="text-xs font-semibold text-[#7A4B2A] mt-0.5">Reg No: 19/2026</p>
              <p className="text-xs text-[#6E4E3A] mt-1 leading-relaxed">
                பாரம்பரியக் கையெழுத்துப் பிரதிகள் மற்றும் பக்திப் பாடல்களைப் பாதுகாத்து அனைவருக்கும் இலவசமாகத் தொகுத்து வழங்கும் அறக்கட்டளை.
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/60 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8C4A27] mb-0.5">
                <Globe className="w-3.5 h-3.5" />
                <span>Digital Partner</span>
              </div>
              <h2 className="font-tamil-serif font-bold text-[#5B1A18] text-base sm:text-lg">
                Hap Tech
              </h2>
              <p className="text-xs text-[#6E4E3A] mt-1 leading-relaxed">
                Sri Bhakti டிஜிட்டல் புத்தகத்தின் இணையதளம், PWA ஆஃப்லைன் கட்டமைப்பு மற்றும் தொழில்நுட்ப கூட்டாளர்.
              </p>
            </div>
            <div className="mt-3">
              <a
                href="https://haptech-black.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B1A18] hover:bg-[#461311] text-[#F8E7BD] text-xs font-bold transition-colors"
              >
                <span>haptech-black.vercel.app</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Custom App / Website Development Banner */}
        <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-br from-[#5B1A18] to-[#3A0E0D] text-[#F8E7BD] border-2 border-[#D9AF5B]/80 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D9AF5B]/20 border border-[#D9AF5B]/60 text-[#F8D878] text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>ஒரே முறை கட்டணம்: ₹1,999/- மட்டும்</span>
              </div>
              <h2 className="font-tamil-serif text-base sm:text-lg font-bold text-[#F8E7BD]">
                உங்கள் யோசனை அல்லது சொந்தப் பாடல் தொகுப்பிற்கு இதே போன்ற செயலி / இணையதளம் வேண்டுமா?
              </h2>
              <p className="text-xs sm:text-sm text-[#EEDBB0] leading-relaxed">
                உங்கள் கோவில், பஜனைக் குழு, சொந்தப் பாடல்கள் அல்லது புதிய எண்ணங்களுக்கென இதே போன்ற
                ஆஃப்லைன் செயலி (App) மற்றும் இணையதளத்தை (Website) மலிவு விலையில் — <strong>ஒரே முறை
                கட்டணம் ₹1,999/-</strong> (One-Time Payment) கட்டணத்தில் உருவாக்கித் தருகிறோம்.
              </p>
            </div>
            <div className="shrink-0">
              <a
                href="https://haptech-black.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#E6C068] to-[#C6922C] text-[#3A0E0D] text-xs sm:text-sm font-bold shadow hover:brightness-105 transition-all whitespace-nowrap"
              >
                <span>Hap Tech-ஐத் தொடர்பு கொள்ள</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#C6922C]/40 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#6E4E3A]">
            © {new Date().getFullYear()} Sri Bhakti • பாரம்பரிய தமிழ் பக்திப் பாடல்கள் • Digital Partner:{' '}
            <a
              href="https://haptech-black.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#5B1A18] underline hover:text-[#8C4A27]"
            >
              Hap Tech
            </a>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#C6922C]/70 bg-[#F4EAD5] hover:bg-[#EAD8B1] text-[#5B1A18] text-xs font-bold"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>நிர்வாகி உள்நுழைவு</span>
          </button>
        </div>
      </div>
    </div>
  );
};
