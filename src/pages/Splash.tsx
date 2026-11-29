import React from 'react';
import BookLogoIntro from '@/components/brand/BookLogoIntro';
import { BRAND } from '@/brand';

interface SplashProps {
  onComplete: () => void;
}

/** شاشة البداية — ورق باستيل مع ملصقات ملوّنة. */
const Splash: React.FC<SplashProps> = ({ onComplete }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slush-sky overflow-hidden"
      style={{ backgroundColor: '#dceeff' }}
      dir="rtl"
    >
      <span className="slush-dot absolute top-[14%] right-[10%] w-12 h-12 bg-slush-sun" aria-hidden />
      <span className="slush-dot absolute bottom-[18%] left-[8%] w-16 h-16 bg-slush-mint" aria-hidden />
      <span className="slush-dot absolute top-[60%] left-[14%] w-6 h-6 bg-slush-ember" aria-hidden />
      <span className="slush-dot absolute bottom-[34%] right-[16%] w-5 h-5 bg-slush-violet" aria-hidden />

      <div className="relative flex flex-col items-center px-6 text-center">
        <BookLogoIntro onComplete={onComplete} />
        <h1 className="slush-display mt-6 text-4xl">{BRAND.name}</h1>
        <p className="mt-3 text-sm font-extrabold text-black/70">
          {BRAND.tagline} — {BRAND.city}
        </p>
      </div>
    </div>
  );
};

export default Splash;
