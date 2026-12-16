import { useCallback, useEffect, useRef, useState } from 'react';

const CHOICE_ORDINALS = [
  'الخيار الأول',
  'الخيار الثاني',
  'الخيار الثالث',
  'الخيار الرابع',
  'الخيار الخامس',
  'الخيار السادس',
];

function normalizeLang(lang: string): string {
  return lang.trim().replace(/_/g, '-').toLowerCase();
}

function pickArabicVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const priorities = ['ar-tn', 'ar-sa', 'ar-eg'];
  for (const target of priorities) {
    const exact = voices.find((v) => normalizeLang(v.lang) === target);
    if (exact) return exact;
    const prefix = voices.find((v) => normalizeLang(v.lang).startsWith(`${target}-`));
    if (prefix) return prefix;
  }

  return voices.find((v) => {
    const l = normalizeLang(v.lang);
    return l === 'ar' || l.startsWith('ar-');
  }) ?? null;
}

export function formatChoicesForSpeech(choices: string[]): string {
  return choices
    .map((choice, idx) => {
      const ordinal = CHOICE_ORDINALS[idx] ?? `الخيار ${idx + 1}`;
      return `${ordinal}: ${choice}`;
    })
    .join('، ');
}

export interface ArabicSpeechController {
  supported: boolean;
  speaking: boolean;
  voiceLang: string | null;
  speakPrompt: (prompt: string) => void;
  speakChoices: (choices: string[]) => void;
  speakAll: (prompt: string, choices?: string[]) => void;
  stop: () => void;
}

export function useArabicSpeech(): ArabicSpeechController {
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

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
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    utteranceRef.current = null;
    setSpeaking(false);
  }, []);

  const speakText = useCallback((rawText: string) => {
    const text = rawText.trim();
    if (!text) return;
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
    try {
      synth.cancel();
    } catch {
      // ignore
    }

    const utterance = new window.SpeechSynthesisUtterance(text);
    const normalized = normalizeLang(voice.lang);
    utterance.voice = voice;
    utterance.lang = normalized.startsWith('ar-tn') ? 'ar-TN' : voice.lang;
    utterance.rate = 0.85;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      setSpeaking(true);
    };
    utterance.onend = () => {
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setSpeaking(false);
      }
    };
    utterance.onerror = () => {
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setSpeaking(false);
      }
    };

    utteranceRef.current = utterance;
    setSpeaking(true);
    synth.speak(utterance);
  }, []);

  const speakPrompt = useCallback(
    (prompt: string) => {
      speakText(prompt);
    },
    [speakText],
  );

  const speakChoices = useCallback(
    (choices: string[]) => {
      if (!choices.length) return;
      speakText(formatChoicesForSpeech(choices));
    },
    [speakText],
  );

  const speakAll = useCallback(
    (prompt: string, choices?: string[]) => {
      const cleanPrompt = prompt.trim();
      const cleanChoices = (choices ?? []).map((c) => c.trim()).filter(Boolean);
      const combined =
        cleanChoices.length > 0
          ? `${cleanPrompt}. ${formatChoicesForSpeech(cleanChoices)}`
          : cleanPrompt;
      speakText(combined);
    },
    [speakText],
  );

  return {
    supported,
    speaking,
    voiceLang: selectedVoice ? selectedVoice.lang : null,
    speakPrompt,
    speakChoices,
    speakAll,
    stop,
  };
}

export default useArabicSpeech;
