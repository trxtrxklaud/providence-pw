import { useState } from 'react';
import { ArrowLeft, Languages, Sparkles } from 'lucide-react';
import { KidsQuiz } from '../components/KidsQuiz';
import {
  LEVEL_3_REFLECTION_PILOT,
  adaptPilotGame,
  type ReflectionLocale,
} from '../games/reflectionGames';

const PAGE_COPY = {
  ar: {
    heading: 'أَلْعَابُ التَّفْكِيرِ',
    subtitle: 'خَمْسَ عَشْرَةَ لُعْبَةً لِلسَّنَةِ الثَّالِثَةِ',
    choose: 'اِخْتَرْ لُعْبَةً لِتَبْدَأَ.',
    language: 'الْعَرَبِيَّةُ',
    back: 'عُدْ إِلَى الأَلْعَابِ',
    difficulty: 'الصُّعُوبَةُ',
  },
  fr: {
    heading: 'Jeux de réflexion',
    subtitle: '15 jeux pour la 3e année',
    choose: 'Choisis un jeu pour commencer.',
    language: 'Français',
    back: 'Retour aux jeux',
    difficulty: 'Difficulté',
  },
} satisfies Record<ReflectionLocale, Record<string, string>>;

export default function KidsReflectionPilotPage() {
  const [locale, setLocale] = useState<ReflectionLocale>('ar');
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const copy = PAGE_COPY[locale];
  const selectedGame = LEVEL_3_REFLECTION_PILOT.find((game) => game.id === selectedGameId) ?? null;
  const direction = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <main
      data-testid="kids-reflection-pilot"
      dir={direction}
      className="mx-auto min-h-screen w-full max-w-3xl space-y-5 bg-slate-50 px-4 py-5 text-slate-900 dark:bg-slate-950 dark:text-white sm:px-6"
      style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}
    >
      <header className="flex items-start justify-between gap-3 rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-lg font-black sm:text-xl">{copy.heading}</h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{copy.subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLocale((current) => current === 'ar' ? 'fr' : 'ar')}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-bold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          aria-label={locale === 'ar' ? 'Afficher en français' : 'Afficher en arabe'}
        >
          <Languages className="h-4 w-4" aria-hidden="true" />
          {copy.language}
        </button>
      </header>

      {selectedGame ? (
        <section className="space-y-4 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black">{locale === 'ar' ? selectedGame.titre_ar : selectedGame.titre_fr}</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {copy.difficulty}: {selectedGame.difficulte} · {locale === 'ar' ? 'السُّؤَالُ' : 'Question'} 1–5
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedGameId(null)}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-bold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {copy.back}
            </button>
          </div>
          <KidsQuiz key={`${selectedGame.id}-${locale}`} questions={adaptPilotGame(selectedGame, locale).questions} locale={locale} />
        </section>
      ) : (
        <section className="space-y-4">
          <p className="px-1 text-sm font-bold text-slate-600 dark:text-slate-300">{copy.choose}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {LEVEL_3_REFLECTION_PILOT.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => setSelectedGameId(game.id)}
                className="min-h-24 rounded-2xl border border-slate-200 bg-white p-4 text-start shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
              >
                <span className="block text-sm font-extrabold">
                  {locale === 'ar' ? game.titre_ar : game.titre_fr} · {String(game.id.slice(-1)).padStart(2, '0')}
                </span>
                <span className="mt-2 block text-xs text-slate-500 dark:text-slate-400">
                  {copy.difficulty}: {game.difficulte} · 5 {locale === 'ar' ? 'أَسْئِلَةٍ' : 'questions'}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
