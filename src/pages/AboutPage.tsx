import React from 'react';
import { BookOpen, Heart, ShieldCheck, Smartphone, WifiOff } from 'lucide-react';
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
            சங்கன்திரடு தேவர் சமுதாய அறக்கட்டளை (Reg No: 19/2026)
          </p>
        </div>

        <TempleDivider />

        <div className="space-y-4 text-sm sm:text-base text-[#3A1E14] leading-relaxed">
          <p>
            <strong>SST BHAJAN</strong> என்பது பாரம்பரிய தமிழ் பக்திப் பாடல்கள் மற்றும் பஜனைப்
            பாடல்களைப் பெரியவர்கள் முதல் இளைய தலைமுறையினர் வரை அனைவரும் எளிமையாகவும் பக்தியுடனும்
            படிப்பதற்காக உருவாக்கப்பட்ட டிஜிட்டல் பக்திப் புத்தகமாகும்.
          </p>
          <p>
            சங்கன்திரடு தேவர் சமுதாய அறக்கட்டளையின் சார்பில் தொகுக்கப்படும் தெய்வ வாரியான பஜனைப்
            பாடல்கள் அனைத்தும் அச்சிடப்பட்ட புத்தகத்தைப் போலத் தெளிவான தமிழ் எழுத்துருக்களுடன்
            இதில் வழங்கப்படுகின்றன.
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
              பிடித்த பாடல்களைப் புத்தகக்குறியிட்டு வைக்கலாம், நகலெடுக்கலாம், வாட்ஸ்அப்பில் பகிரலாம் மற்றும் அச்சிடலாம்.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#C6922C]/40 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#6E4E3A]">
            © {new Date().getFullYear()} SST BHAJAN • சங்கன்திரடு தேவர் சமுதாய அறக்கட்டளை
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
