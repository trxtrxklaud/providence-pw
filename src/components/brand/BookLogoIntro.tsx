import { useCallback, useEffect, useRef, useState } from 'react';
import { BRAND } from '@/brand';

interface BookLogoIntroProps {
  className?: string;
  imageClassName?: string;
  onComplete?: () => void;
}

const INTRO_DURATION_MS = 1250;
export const FENNEC_GLB_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261016_125948_52f145de-4509-41e1-9289-523cf0ac9c86.glb';

const dynamicImport = new Function('specifier', 'return import(specifier)') as (
  specifier: string
) => Promise<any>;

const INTRO_STYLES = `
  .enaya-login-logo {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 180px;
    min-height: 96px;
    isolation: isolate;
  }
  @media (min-width: 640px) {
    .enaya-login-logo {
      min-width: 210px;
      min-height: 112px;
    }
  }
  .enaya-login-logo-badge {
    position: relative;
    z-index: 3;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transform-origin: center center;
    will-change: transform, opacity;
  }
  .enaya-login-logo-image {
    position: relative;
    z-index: 2;
    display: block;
    transform: none;
    opacity: 1;
  }
  .enaya-login-fox {
    position: absolute;
    z-index: 4;
    top: 50%;
    left: 50%;
    width: 100px;
    height: 100px;
    margin-top: -50px;
    margin-left: -50px;
    pointer-events: none;
    opacity: 0;
    will-change: transform, opacity;
    filter: drop-shadow(0 12px 20px rgba(18, 10, 4, 0.45));
    display: flex;
    align-items: center;
    justify-content: center;
  }
  @media (min-width: 640px) {
    .enaya-login-fox {
      width: 114px;
      height: 114px;
      margin-top: -57px;
      margin-left: -57px;
    }
  }
  .enaya-login-fox-canvas {
    width: 100%;
    height: 100%;
    display: block;
    pointer-events: none;
  }
  .enaya-login-logo.is-running .enaya-login-logo-badge {
    animation: enaya-logo-bump 1250ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .enaya-login-logo.is-running .enaya-login-fox {
    animation: enaya-fox-knockout 1250ms cubic-bezier(0.22, 0.88, 0.32, 1) both;
  }
  /*
   * 1) شعار المدرسة يدخل من اليمين، يتأهب ثم يضرب الثعلب ضربة كرتونية خفيفة عند ~38% (475ms)،
   *    ثم يرتدّ بنعومة ويستقر وحده ثابتاً في مركز المشهد.
   */
  @keyframes enaya-logo-bump {
    0% {
      opacity: 0;
      transform: translate3d(56px, -4px, 0) scale(0.86) rotate(8deg);
    }
    18% {
      opacity: 1;
      transform: translate3d(42px, -2px, 0) scale(0.96) rotate(5deg);
    }
    28% {
      opacity: 1;
      transform: translate3d(50px, -2px, 0) scale(0.94) rotate(8deg);
    }
    38% {
      opacity: 1;
      transform: translate3d(-8px, 0px, 0) scale(1.08) rotate(-6deg);
    }
    50% {
      opacity: 1;
      transform: translate3d(10px, 0px, 0) scale(0.97) rotate(2deg);
    }
    66% {
      opacity: 1;
      transform: translate3d(-2px, 0px, 0) scale(1.02) rotate(0deg);
    }
    82%, 100% {
      opacity: 1;
      transform: translate3d(0px, 0px, 0) scale(1) rotate(0deg);
    }
  }
  /*
   * 2) ثعلب الفنك ثلاثي الأبعاد (.glb) يقف بجانب الشعار واضحةً ملامحه ونظارته،
   *    وعندما يضربه الشعار عند ~38% (475ms) يتلقى الضربة الكرتونية ويندفع خارج المشهد ويختفي تماماً.
   */
  @keyframes enaya-fox-knockout {
    0% {
      opacity: 0;
      transform: translate3d(-82px, 8px, 0) scale(0.86) rotate(4deg);
    }
    14% {
      opacity: 1;
      transform: translate3d(-66px, 0px, 0) scale(1) rotate(0deg);
    }
    36% {
      opacity: 1;
      transform: translate3d(-64px, 0px, 0) scale(1) rotate(2deg);
    }
    41% {
      opacity: 1;
      transform: translate3d(-82px, -4px, 0) scale(1.10, 0.90) rotate(-16deg);
    }
    58% {
      opacity: 0.95;
      transform: translate3d(-136px, -34px, 0) scale(0.92) rotate(-30deg);
    }
    78% {
      opacity: 0.42;
      transform: translate3d(-186px, -62px, 0) scale(0.66) rotate(-44deg);
    }
    92%, 100% {
      opacity: 0;
      transform: translate3d(-220px, -80px, 0) scale(0.46) rotate(-54deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .enaya-login-logo .enaya-login-fox {
      display: none !important;
      animation: none !important;
    }
    .enaya-login-logo .enaya-login-logo-badge,
    .enaya-login-logo .enaya-login-logo-image {
      animation: none !important;
      opacity: 1 !important;
      transform: none !important;
    }
  }
`;

export default function BookLogoIntro({
  className = 'p-1.5 rounded-full bg-white/95 shadow-[0_12px_32px_rgba(18,10,4,0.38)] ring-2 ring-amber-300/80',
  imageClassName = 'w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-full',
  onComplete,
}: BookLogoIntroProps) {
  const [running, setRunning] = useState(false);
  const [glbLoaded, setGlbLoaded] = useState(false);
  const [logoSrc, setLogoSrc] = useState<string>(BRAND.logo);
  const foxWrapRef = useRef<HTMLDivElement | null>(null);
  const badgeWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const finishIntro = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setRunning(false);
    onCompleteRef.current?.();
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      finishIntro();
      return;
    }

    let cancelled = false;
    let rendererInstance: any = null;
    let rafId: number | null = null;
    let idleTimer: number | null = null;
    let idleHandle: number | null = null;

    const startKnockoutCycle = () => {
      if (cancelled) return;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      setRunning(true);
      window.requestAnimationFrame(() => {
        if (cancelled) return;
        for (const el of [foxWrapRef.current, badgeWrapRef.current]) {
          if (!el) continue;
          for (const anim of el.getAnimations()) {
            anim.cancel();
            anim.play();
          }
        }
      });
      timerRef.current = window.setTimeout(finishIntro, INTRO_DURATION_MS);
    };

    const loadThreeGlb = async () => {
      try {
        const [THREE, gltfMod] = await Promise.all([
          dynamicImport('three'),
          dynamicImport('three/addons/loaders/GLTFLoader.js'),
        ]);
        if (cancelled || !canvasRef.current) return;

        const GLTFLoader = gltfMod.GLTFLoader;
        const offscreenCanvas = document.createElement('canvas');
        offscreenCanvas.width = 224;
        offscreenCanvas.height = 224;

        const renderer = new THREE.WebGLRenderer({
          canvas: offscreenCanvas,
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: true,
        });
        rendererInstance = renderer;
        renderer.setPixelRatio(2);
        renderer.setSize(112, 112, false);
        if (THREE.SRGBColorSpace) {
          renderer.outputColorSpace = THREE.SRGBColorSpace;
        }
        if (THREE.ACESFilmicToneMapping) {
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 1.1;
        }

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 25);
        camera.position.set(0, 0.02, 3.12);
        camera.lookAt(0, 0, 0);

        const ambientLight = new THREE.AmbientLight(0xffffff, 1.35);
        scene.add(ambientLight);

        const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
        keyLight.position.set(2.2, 3.2, 4.0);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xfdba74, 0.95);
        rimLight.position.set(-2.5, 1.5, 2.0);
        scene.add(rimLight);

        const blitTo2DCanvas = () => {
          const dst = canvasRef.current;
          if (!dst) return;
          const ctx2d = dst.getContext('2d');
          if (!ctx2d) return;
          ctx2d.clearRect(0, 0, dst.width, dst.height);
          ctx2d.drawImage(offscreenCanvas, 0, 0, dst.width, dst.height);
        };

        const loader = new GLTFLoader();
        loader.load(
          FENNEC_GLB_URL,
          (gltf: any) => {
            if (cancelled || !gltf?.scene) return;
            const model = gltf.scene;
            model.traverse((child: any) => {
              if (child?.isMesh && child.material) {
                const mats = Array.isArray(child.material) ? child.material : [child.material];
                for (const m of mats) {
                  if (m.emissiveMap && m.map) {
                    m.emissiveIntensity = 0.35;
                  }
                }
              }
            });
            const box = new THREE.Box3().setFromObject(model);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const scale = 1.62 / maxDim;
            model.scale.setScalar(scale);
            model.position.sub(center.multiplyScalar(scale));
            model.rotation.y = 0.18;

            scene.add(model);
            renderer.render(scene, camera);
            blitTo2DCanvas();
            setGlbLoaded(true);

            startKnockoutCycle();

            const startTime = performance.now();
            const animateModel = (now: number) => {
              if (cancelled) return;
              const elapsed = now - startTime;
              if (elapsed <= INTRO_DURATION_MS) {
                // دوران تفاعلي للثعلب أثناء الضربة الكرتونية والاندفاع للخارج
                const impactProgress = Math.max(0, (elapsed - 440) / 650);
                model.rotation.y = 0.18 - impactProgress * 0.85;
                model.rotation.z = impactProgress * 0.28;
                renderer.render(scene, camera);
                blitTo2DCanvas();
                rafId = window.requestAnimationFrame(animateModel);
              }
            };
            rafId = window.requestAnimationFrame(animateModel);
          },
          undefined,
          () => {
            finishIntro();
          }
        );
      } catch {
        finishIntro();
      }
    };

    const scheduleThreeLoad = () => {
      if (cancelled) return;
      const w = window as unknown as {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof w.requestIdleCallback === 'function') {
        idleHandle = w.requestIdleCallback(() => {
          if (!cancelled && (typeof navigator === 'undefined' || navigator.onLine)) {
            void loadThreeGlb();
          }
        }, { timeout: 600 });
      } else {
        idleTimer = window.setTimeout(() => {
          if (!cancelled && (typeof navigator === 'undefined' || navigator.onLine)) {
            void loadThreeGlb();
          }
        }, 120);
      }
    };

    window.requestAnimationFrame(scheduleThreeLoad);

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        finishIntro();
      }
    };

    reducedMotion.addEventListener('change', handleMotionChange);
    return () => {
      cancelled = true;
      const w = window as unknown as { cancelIdleCallback?: (id: number) => void };
      if (idleHandle !== null && typeof w.cancelIdleCallback === 'function') {
        w.cancelIdleCallback(idleHandle);
      }
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (rendererInstance) {
        try {
          rendererInstance.dispose();
        } catch {
          // ignore
        }
      }
      reducedMotion.removeEventListener('change', handleMotionChange);
    };
  }, [finishIntro]);

  return (
    <div
      className={`enaya-login-logo ${running && glbLoaded ? 'is-running' : ''}`}
      data-glb-loaded={glbLoaded ? 'true' : 'false'}
    >
      <style>{INTRO_STYLES}</style>
      <div
        ref={foxWrapRef}
        className="enaya-login-fox"
        data-testid={running && glbLoaded ? 'enaya-login-fox' : 'enaya-login-fox-idle'}
        data-glb-loaded={glbLoaded ? 'true' : 'false'}
        style={{ visibility: running && glbLoaded ? 'visible' : 'hidden' }}
        aria-hidden="true"
      >
        <canvas
          ref={canvasRef}
          width={224}
          height={224}
          className="enaya-login-fox-canvas"
        />
      </div>
      <div ref={badgeWrapRef} className={`enaya-login-logo-badge ${className}`}>
        <img
          src={logoSrc}
          alt={BRAND.name}
          className={`enaya-login-logo-image ${imageClassName}`}
          onError={() => {
            if (logoSrc === BRAND.logo) setLogoSrc('/brand/school-logo.png');
            finishIntro();
          }}
        />
      </div>
    </div>
  );
}
