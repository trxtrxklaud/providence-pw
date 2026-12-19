import { useCallback, useEffect, useRef, useState } from 'react';
import {
  formatChoiceForSpeech,
  formatChoiceForSpeechAsync,
  prepareTextForArabicSpeechAsync,
  splitIntoSpeechSegmentsAsync,
} from '../utils/pronunciation';

export const ARABIC_TTS_RATE = 0.76;
export const ARABIC_TTS_PITCH = 1.0;
export const ARABIC_TTS_VOLUME = 1.0;
export const SENTENCE_PAUSE_MS = 250;
export const PROMPT_TO_CHOICES_PAUSE_MS = 300;
export const BETWEEN_CHOICES_PAUSE_MS = 200;

interface SpeechQueueItem {
  text: string;
  pauseAfterMs: number;
}

function normalizeLang(lang: string): string {
  return lang.trim().replace(/_/g, '-').toLowerCase();
}

function isArabicVoice(voice: SpeechSynthesisVoice): boolean {
  const l = normalizeLang(voice.lang || '');
  return l === 'ar' || l.startsWith('ar-');
}

function selectByPriority(candidates: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!candidates.length) return null;

  // 1. voice.lang === "ar-TN" (or ar-tn-*)
  const arTn = candidates.find((v) => {
    const l = normalizeLang(v.lang);
    return l === 'ar-tn' || l.startsWith('ar-tn-');
  });
  if (arTn) return arTn;

  // 2. voice.name يحتوي "Tunisia" أو "Tunis" أو "Tounsi"
  const tunisByName = candidates.find((v) => /tunisia|tunis|tounsi/i.test(v.name || ''));
  if (tunisByName) return tunisByName;

  // 3. voice.lang === "ar" و localService = true
  const arLocal = candidates.find(
    (v) => normalizeLang(v.lang) === 'ar' && v.localService === true,
  );
  if (arLocal) return arLocal;

  // 4. voice.lang === "ar-SA" (فصحى)
  const arSa = candidates.find((v) => {
    const l = normalizeLang(v.lang);
    return l === 'ar-sa' || l.startsWith('ar-sa-');
  });
  if (arSa) return arSa;

  // 5. أي voice يبدأ بـ ar
  return candidates[0] ?? null;
}

/**
 * اختيار أفضل صوت عربي متاح:
 * - يستبعد كلياً أي صوت يبدأ بـ en أو أي صوت غير عربي.
 * - يفضّل الصوت المحلي (localService = true) على البعيد إن وُجد أي صوت عربي محلي.
 */
export function pickArabicVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const arabicVoices = voices.filter((v) => {
    const l = normalizeLang(v.lang || '');
    if (l.startsWith('en')) return false;
    return isArabicVoice(v);
  });

  if (!arabicVoices.length) return null;

  const localArabic = arabicVoices.filter((v) => v.localService === true);
  if (localArabic.length > 0) {
    return selectByPriority(localArabic);
  }

  return selectByPriority(arabicVoices);
}

export function formatChoicesForSpeech(choices: string[]): string {
  return choices
    .map((choice, idx) => formatChoiceForSpeech(idx, choice))
    .join('، ');
}

export interface SpeakPromptOptions {
  /**
   * تُستدعى مرة واحدة عند بدء أول utterance فعلياً (onstart).
   * لا تُستدعى إذا لم يبدأ المحرّك (صوت غير مدعوم / نص فارغ) أو استدُعيت
   * stop() قبل البدء — على المcaller أن يضع سقفاً زمنياً (cap) كأمان.
   */
  onstart?: () => void;
  /**
   * تُستدعى مرة واحدة عند نهاية الجلسة (onend/onerror لآخر utterance).
   * لا تُستدعى عند stop() (تغيير الجلسة) أو عند عدم دعم المحرّك/نص فارغ.
   */
  onend?: () => void;
}

export interface ArabicSpeechController {
  supported: boolean;
  speaking: boolean;
  voiceLang: string | null;
  speakPrompt: (prompt: string, options?: SpeakPromptOptions) => void;
  speakChoices: (choices: string[]) => void;
  speakAll: (prompt: string, choices?: string[]) => void;
  speakLines: (lines: string[]) => void;
  stop: () => void;
}

export function useArabicSpeech(): ArabicSpeechController {
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const timerRef = useRef<number | null>(null);
  const sessionRef = useRef(0);

  const clearScheduledTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    sessionRef.current += 1;
    clearScheduledTimer();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    utteranceRef.current = null;
    setSpeaking(false);
  }, [clearScheduledTimer]);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof window.SpeechSynthesisUtterance === 'undefined'
    ) {
      setSupported(false);
      setSelectedVoice(null);
      voiceRef.current = null;
      return undefined;
    }

    const synth = window.speechSynthesis;

    const loadVoices = () => {
      const voices = synth.getVoices ? synth.getVoices() : [];
      const chosen = pickArabicVoice(voices);
      voiceRef.current = chosen;
      setSelectedVoice(chosen);
      setSupported(Boolean(chosen));
    };

    loadVoices();
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', loadVoices);
    } else {
      synth.onvoiceschanged = loadVoices;
    }

    return () => {
      sessionRef.current += 1;
      clearScheduledTimer();
      if (typeof synth.removeEventListener === 'function') {
        synth.removeEventListener('voiceschanged', loadVoices);
      } else if (synth.onvoiceschanged === loadVoices) {
        synth.onvoiceschanged = null;
      }
      try {
        synth.cancel();
      } catch {
        // ignore cancel failures on unmount
      }
      utteranceRef.current = null;
    };
  }, [clearScheduledTimer]);

  const speakQueue = useCallback(
    (items: SpeechQueueItem[], targetSession: number, options?: SpeakPromptOptions) => {
      if (sessionRef.current !== targetSession) return;
      const validItems = items.filter((it) => it.text.trim().length > 0);
      if (validItems.length === 0) {
        setSpeaking(false);
        return;
      }

      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        typeof window.SpeechSynthesisUtterance === 'undefined'
      ) {
        return;
      }

      const voice = voiceRef.current;
      if (!voice) return;

      const synth = window.speechSynthesis;
      clearScheduledTimer();

      try {
        synth.cancel();
      } catch {
        // ignore
      }

      const normalized = normalizeLang(voice.lang);
      const targetLang = normalized.startsWith('ar-tn') ? 'ar-TN' : voice.lang;

      // Hooks fire at most once per session (idempotent) and only while this
      // session is current (stop()/unmount bumps sessionRef → no-ops).
      // The early-return paths above (empty text / engine unsupported / no
      // voice) intentionally fire nothing — callers with timing guarantees
      // must add their own caps.
      let startFired = false;
      let endFired = false;
      const fireStart = () => {
        if (sessionRef.current === targetSession && !startFired) {
          startFired = true;
          options?.onstart?.();
        }
      };
      const fireEnd = () => {
        if (sessionRef.current === targetSession && !endFired) {
          endFired = true;
          options?.onend?.();
        }
      };

      const playAt = (index: number) => {
        if (sessionRef.current !== targetSession) return;
        const item = validItems[index];
        if (!item) {
          utteranceRef.current = null;
          setSpeaking(false);
          fireEnd();
          return;
        }

        const utterance = new window.SpeechSynthesisUtterance(item.text);
        utterance.voice = voice;
        utterance.lang = targetLang;
        utterance.rate = ARABIC_TTS_RATE;
        utterance.pitch = ARABIC_TTS_PITCH;
        utterance.volume = ARABIC_TTS_VOLUME;

        utterance.onstart = () => {
          if (sessionRef.current === targetSession) {
            setSpeaking(true);
            fireStart();
          }
        };

        utterance.onend = () => {
          if (sessionRef.current !== targetSession) return;
          const nextIndex = index + 1;
          if (nextIndex >= validItems.length) {
            utteranceRef.current = null;
            setSpeaking(false);
            fireEnd();
            return;
          }
          const delay = Math.max(0, item.pauseAfterMs);
          timerRef.current = window.setTimeout(() => {
            timerRef.current = null;
            playAt(nextIndex);
          }, delay);
        };

        utterance.onerror = () => {
          if (sessionRef.current === targetSession) {
            utteranceRef.current = null;
            setSpeaking(false);
            fireEnd();
          }
        };

        utteranceRef.current = utterance;
        setSpeaking(true);
        synth.speak(utterance);
      };

      playAt(0);
    },
    [clearScheduledTimer],
  );

  const speakPrompt = useCallback(
    (prompt: string, options?: SpeakPromptOptions) => {
      sessionRef.current += 1;
      const mySession = sessionRef.current;
      void splitIntoSpeechSegmentsAsync(prompt).then((segments) => {
        const queue: SpeechQueueItem[] = segments.map((seg, idx) => ({
          text: seg,
          pauseAfterMs: idx < segments.length - 1 ? SENTENCE_PAUSE_MS : 0,
        }));
        speakQueue(queue, mySession, options);
      });
    },
    [speakQueue],
  );

  const speakChoices = useCallback(
    (choices: string[]) => {
      const cleanChoices = choices.map((c) => c.trim()).filter(Boolean);
      if (!cleanChoices.length) return;
      sessionRef.current += 1;
      const mySession = sessionRef.current;
      void Promise.all(
        cleanChoices.map((choice, idx) => formatChoiceForSpeechAsync(idx, choice)),
      ).then((formatted) => {
        const queue: SpeechQueueItem[] = formatted.map((text, idx) => ({
          text,
          pauseAfterMs: idx < formatted.length - 1 ? BETWEEN_CHOICES_PAUSE_MS : 0,
        }));
        speakQueue(queue, mySession);
      });
    },
    [speakQueue],
  );

  const speakAll = useCallback(
    (prompt: string, choices?: string[]) => {
      sessionRef.current += 1;
      const mySession = sessionRef.current;
      const cleanChoices = (choices ?? []).map((c) => c.trim()).filter(Boolean);

      void (async () => {
        const promptSegments = await splitIntoSpeechSegmentsAsync(prompt);
        const queue: SpeechQueueItem[] = [];

        promptSegments.forEach((seg, idx) => {
          const isLastPrompt = idx === promptSegments.length - 1;
          queue.push({
            text: seg,
            pauseAfterMs: isLastPrompt
              ? cleanChoices.length > 0
                ? PROMPT_TO_CHOICES_PAUSE_MS
                : 0
              : SENTENCE_PAUSE_MS,
          });
        });

        for (let idx = 0; idx < cleanChoices.length; idx += 1) {
          const formatted = await formatChoiceForSpeechAsync(idx, cleanChoices[idx]);
          const text = formatted || (await prepareTextForArabicSpeechAsync(cleanChoices[idx]));
          queue.push({
            text,
            pauseAfterMs: idx < cleanChoices.length - 1 ? BETWEEN_CHOICES_PAUSE_MS : 0,
          });
        }

        speakQueue(queue, mySession);
      })();
    },
    [speakQueue],
  );

  const speakLines = useCallback(
    (lines: string[]) => {
      const clean = lines.map((l) => l.trim()).filter(Boolean);
      if (!clean.length) return;
      sessionRef.current += 1;
      const mySession = sessionRef.current;
      const queue: SpeechQueueItem[] = clean.map((text, idx) => ({
        text,
        pauseAfterMs: idx < clean.length - 1 ? SENTENCE_PAUSE_MS : 0,
      }));
      speakQueue(queue, mySession);
    },
    [speakQueue],
  );

  return {
    supported,
    speaking,
    voiceLang: selectedVoice ? selectedVoice.lang : null,
    speakPrompt,
    speakChoices,
    speakAll,
    speakLines,
    stop,
  };
}

export default useArabicSpeech;
