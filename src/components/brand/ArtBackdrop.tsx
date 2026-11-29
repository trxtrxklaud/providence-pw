import { useMemo } from 'react';

interface ArtBackdropProps {
  /** كثافة النجوم (للسماء الليلية) */
  stars?: number;
  /** إظهار مشهد المدرسة والأطفال أسفل السماء */
  scenery?: boolean;
  className?: string;
}

/**
 * خلفية «اللوحة الفنية»: سماء سينمائية (ليل → غروب) بنجوم متلألئة،
 * قمر متوهّج، غيوم منجرفة، بالونات طائرة، قوس قزح، وتلال المدرسة
 * مع رسوم الأطفال الأصلية للتطبيق.
 */
export default function ArtBackdrop({ stars = 26, scenery = true, className = '' }: ArtBackdropProps) {
  const starField = useMemo(
    () =>
      Array.from({ length: stars }).map((_, i) => {
        const left = (i * 37.7 + 11) % 100;
        const top = (i * 23.3 + 5) % 52;
        const size = 2 + ((i * 7) % 3);
        const delay = (i * 0.43) % 3;
        return { left, top, size, delay };
      }),
    [stars],
  );

  return (
    <div className={`enaya-cinematic-sky pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      {/* النجوم */}
      {starField.map((s, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            animation: `enaya-twinkle 2.8s ease-in-out ${s.delay}s infinite`,
          }}
        />
      ))}

      {/* القمر المتوهّج */}
      <div
        className="absolute rounded-full"
        style={{
          top: '6%',
          left: '10%',
          width: 64,
          height: 64,
          background: 'radial-gradient(circle at 35% 35%, #fefce8, #fde68a 60%, #f59e0b)',
          boxShadow: '0 0 34px 10px rgba(253, 230, 138, 0.55)',
        }}
      />

      {/* الغيوم */}
      {['12%', '34%', '58%'].map((top, i) => (
        <div
          key={top}
          className="absolute flex gap-1 opacity-70"
          style={{
            top,
            animation: `enaya-drift ${26 + i * 9}s linear infinite`,
            animationDelay: `${-i * 7}s`,
          }}
        >
          {[46, 64, 40].map((w, j) => (
            <span
              key={j}
              className="block rounded-full bg-white/85 blur-[1px]"
              style={{ width: w, height: w * 0.55 }}
            />
          ))}
        </div>
      ))}

      {/* البالونات الطائرة */}
      <span className="enaya-animate-balloon absolute text-3xl" style={{ top: '16%', right: '12%' }}>🎈</span>
      <span className="enaya-animate-balloon absolute text-2xl" style={{ top: '30%', right: '26%', animationDelay: '1.4s' }}>🎈</span>
      <span className="enaya-animate-balloon absolute text-xl" style={{ top: '10%', right: '38%', animationDelay: '2.6s' }}>🪁</span>
      <span className="absolute text-lg" style={{ top: '22%', left: '30%', animation: 'enaya-twinkle 3.4s ease-in-out infinite' }}>✨</span>
      <span className="absolute text-base" style={{ top: '38%', right: '8%', animation: 'enaya-twinkle 2.4s ease-in-out 1s infinite' }}>⭐</span>

      {scenery && (
        <>
          {/* قوس قزح */}
          <div
            className="absolute left-1/2 -translate-x-1/2 rounded-t-full opacity-50"
            style={{
              bottom: '16%',
              width: '130%',
              height: 190,
              background:
                'radial-gradient(closest-side, transparent 62%, rgba(248,113,113,0.55) 63%, rgba(251,146,60,0.55) 68%, rgba(250,204,21,0.55) 73%, rgba(52,211,153,0.55) 78%, rgba(56,189,248,0.55) 83%, transparent 84%)',
            }}
          />
          {/* التلال */}
          <svg className="absolute bottom-0 left-0 h-28 w-full" viewBox="0 0 400 110" preserveAspectRatio="none">
            <ellipse cx="70" cy="125" rx="150" ry="60" fill="#166534" opacity="0.85" />
            <ellipse cx="330" cy="130" rx="170" ry="62" fill="#15803d" opacity="0.9" />
            <ellipse cx="200" cy="140" rx="220" ry="55" fill="#22c55e" opacity="0.55" />
          </svg>
          {/* المدرسة والأطفال */}
          <img
            src="/images/hero-school.svg"
            alt=""
            className="absolute bottom-6 right-4 h-24 opacity-95 drop-shadow-lg"
            draggable={false}
          />
          <img
            src="/images/children-uniforms.svg"
            alt=""
            className="enaya-animate-float-soft absolute bottom-4 left-4 h-20 drop-shadow-lg"
            draggable={false}
          />
        </>
      )}
    </div>
  );
}
