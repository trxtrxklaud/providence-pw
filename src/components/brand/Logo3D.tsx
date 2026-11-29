import { useRef, useState } from 'react';
import { BRAND } from '@/brand';

interface Logo3DProps {
  size?: number;
  glow?: boolean;
}

/**
 * شعار المدرسة الأصلي بتأثير ثلاثي الأبعاد تفاعلي:
 * يميل مع حركة الإصبع/الفأرة ويطفو مع توهّج ذهبي.
 */
export default function Logo3D({ size = 112, glow = true }: Logo3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMove = (clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (clientX - rect.left) / rect.width - 0.5;
    const py = (clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -py * 16, y: px * 16 });
  };

  return (
    <div style={{ perspective: 700 }}>
      <div
        ref={ref}
        role="img"
        aria-label={`شعار ${BRAND.name}`}
        className="enaya-logo-3d enaya-animate-float relative overflow-hidden rounded-[28%] bg-white"
        style={{
          width: size,
          height: size,
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transition: 'transform 0.18s ease-out',
        }}
        onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        onTouchMove={(e) => {
          const t = e.touches[0];
          if (t) handleMove(t.clientX, t.clientY);
        }}
        onTouchEnd={() => setTilt({ x: 0, y: 0 })}
      >
        <img
          src={BRAND.logo}
          alt={`شعار ${BRAND.name}`}
          className="h-full w-full object-cover"
          draggable={false}
        />
        {/* لمعة زجاجية علوية */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(135deg, rgba(255,255,255,0.5) 0%, transparent 42%)',
          }}
        />
        {glow && (
          <div
            className="pointer-events-none absolute -inset-2 -z-10 rounded-[30%] opacity-60 blur-xl"
            style={{
              background:
                'conic-gradient(from 0deg, #fbbf24, #fb7185, #c026d3, #38bdf8, #fbbf24)',
            }}
          />
        )}
      </div>
    </div>
  );
}
