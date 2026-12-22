import { useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Lock, RotateCcw, X } from 'lucide-react';
import { extractKidsApiError, submitChildAnswers } from '../kidsApi';
import type {
  KidsGameQuestion,
  KidsStoryQuestion,
  KidsSubmissionAnswer,
  KidsSubmissionRecord,
} from '../types';

type QuizQuestion = KidsGameQuestion | KidsStoryQuestion;

interface KidsQuizProps {
  questions: QuizQuestion[];
  locale?: 'ar' | 'fr';
  contentId?: number;
  studentId?: number;
  initialSubmission?: KidsSubmissionRecord | null;
  onSubmitted?: (submission: KidsSubmissionRecord) => void;
}

export function KidsQuiz({
  questions,
  locale,
  contentId,
  studentId,
  initialSubmission = null,
  onSubmitted,
}: KidsQuizProps) {
  const copy = locale === 'fr'
    ? {
        noQuestions: 'Aucune question disponible pour le moment.',
        graded: 'La réponse est corrigée et ne peut pas être renvoyée.',
        result: 'Résultat validé :',
        score: 'Note :',
        approved: 'La correction a été validée par l’enseignant.',
        excellent: 'Excellent ! Très bon résultat 🎉',
        good: 'Bien joué ! Tu peux encore progresser 👍',
        retry: 'Continue à t’entraîner, tu vas progresser 💪',
        yourScore: 'Ton résultat :',
        saving: 'Enregistrement et envoi des réponses…',
        gradedApproved: 'Réponse corrigée et validée',
        sent: 'Tes réponses ont été envoyées à l’enseignant.',
        previous: 'Une réponse précédente est en attente de correction. Tu peux la renvoyer.',
        question: 'Question',
        of: 'sur',
        scoreLabel: 'Résultat :',
        right: 'Bonne réponse ! Bravo 🎉',
        wrong: 'Réponse incorrecte',
        next: 'Question suivante',
        finish: 'Terminer et envoyer le résultat',
        retryButton: 'Recommencer',
      }
    : locale === 'ar'
    ? {
        noQuestions: 'لَا تُوجَدُ أَسْئِلَةٌ مُتَاحَةٌ حَالِيًّا.',
        graded: 'لَقَدْ صُحِّحَتِ الْإِجَابَةُ، وَلَا يُمْكِنُ إِعَادَةُ إِرْسَالِهَا.',
        result: 'النَّتِيجَةُ الْمُعْتَمَدَةُ:',
        score: 'الدَّرَجَةُ:',
        approved: 'اعْتَمَدَ الْمُعَلِّمُ التَّصْحِيحَ.',
        excellent: 'مُمْتَازٌ! نَتِيجَةٌ رَائِعَةٌ 🎉',
        good: 'جَيِّدٌ! يُمْكِنُكَ التَّحَسُّنُ أَكْثَرَ 👍',
        retry: 'لَا بَأْسَ، حَاوِلْ مَرَّةً أُخْرَى وَسَتَتَحَسَّنُ 💪',
        yourScore: 'نَتِيجَتُكَ:',
        saving: 'جَارٍ حِفْظُ الْإِجَابَاتِ وَإِرْسَالُهَا...',
        gradedApproved: 'صُحِّحَتِ الْإِجَابَةُ وَاعْتُمِدَتْ.',
        sent: 'لَقَدْ أُرْسِلَتْ إِجَابَاتُكَ إِلَى الْمُعَلِّمِ بِنَجَاحٍ.',
        previous: 'لَقَدْ أَرْسَلْتَ إِجَابَةً سَابِقَةً (وَهِيَ قَيْدَ التَّصْحِيحِ) — يُمْكِنُكَ إِعَادَةُ إِرْسَالِهَا قَبْلَ التَّصْحِيحِ.',
        question: 'السُّؤَالُ',
        of: 'مِنْ',
        scoreLabel: 'النَّتِيجَةُ:',
        right: 'إِجَابَةٌ صَحِيحَةٌ! أَحْسَنْتَ 🎉',
        wrong: 'إِجَابَةٌ غَيْرُ صَحِيحَةٍ.',
        next: 'السُّؤَالُ التَّالِي',
        finish: 'اِنْتَهِ وَأَرْسِلِ النَّتِيجَةَ',
        retryButton: 'أَعِدِ الْمُحَاوَلَةَ',
      }
    : {
        noQuestions: 'لا توجد أسئلة متاحة حالياً',
        graded: 'تم تصحيح الإجابة ولا يمكن إعادة الإرسال',
        result: 'النتيجة المعتمدة:',
        score: 'الدرجة:',
        approved: 'تم اعتماد التصحيح من قبل المعلم.',
        excellent: 'ممتاز! نتيجة رائعة 🎉',
        good: 'جيد! يمكنك التحسن أكثر 👍',
        retry: 'لا بأس، حاول مرة أخرى وستتحسن 💪',
        yourScore: 'نتيجتك:',
        saving: 'جارٍ حفظ وإرسال الإجابات...',
        gradedApproved: 'تم تصحيح الإجابة واعتمادها',
        sent: 'تم إرسال إجاباتك بنجاح إلى المعلم',
        previous: 'تم إرسال إجابة سابقة (قيد التصحيح) — يمكنك إعادة الإرسال قبل التصحيح.',
        question: 'السؤال',
        of: 'من',
        scoreLabel: 'النتيجة:',
        right: 'إجابة صحيحة! أحسنت 🎉',
        wrong: 'إجابة غير صحيحة',
        next: 'السؤال التالي',
        finish: 'إنهاء وإرسال النتيجة',
        retryButton: 'إعادة المحاولة',
      };
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<KidsSubmissionAnswer[]>([]);
  const [finished, setFinished] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<KidsSubmissionRecord | null>(initialSubmission);

  const total = questions.length;
  const isGraded = submission?.status === 'graded';

  const reset = () => {
    if (isGraded) return;
    setIndex(0);
    setSelected(null);
    setScore(0);
    setAnswers([]);
    setFinished(false);
    setSubmitError(null);
  };

  if (total === 0) {
    return (
      <div className="text-center py-6">
        <p className="text-xs text-slate-500 dark:text-slate-400">{copy.noQuestions}</p>
      </div>
    );
  }

  if (isGraded && submission) {
    const gradedRes = submission.results;
    return (
      <div className="space-y-3 text-center rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-5">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/60 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
          <Lock className="w-5 h-5" />
        </div>
        <h4 className="text-sm font-black text-emerald-800 dark:text-emerald-200">
          {copy.graded}
        </h4>
        {gradedRes ? (
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
            {copy.result} {gradedRes.correct} {copy.of} {gradedRes.total} ({copy.score} {gradedRes.score})
          </p>
        ) : (
          <p className="text-xs text-slate-600 dark:text-slate-300">{copy.approved}</p>
        )}
      </div>
    );
  }

  const handleFinish = async (finalAnswers: KidsSubmissionAnswer[]) => {
    setFinished(true);
    setSubmitError(null);

    if (!contentId || !studentId) {
      return;
    }

    setSubmitting(true);
    try {
      const saved = await submitChildAnswers(contentId, {
        student_id: studentId,
        answers: finalAnswers,
      });
      setSubmission(saved);
      onSubmitted?.(saved);
    } catch (err: unknown) {
      const apiErr = extractKidsApiError(err, 'تعذر إرسال الإجابات، يرجى المحاولة لاحقاً');
      setSubmitError(apiErr.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (finished) {
    const pct = Math.round((score / total) * 100);
    const message =
      pct >= 80
        ? copy.excellent
        : pct >= 50
          ? copy.good
          : copy.retry;

    return (
      <div dir={locale ? (locale === 'ar' ? 'rtl' : 'ltr') : undefined} className="space-y-4 text-center">
        <div className="mx-auto w-16 h-16 rounded-3xl bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-2xl">
          {pct >= 80 ? '🏆' : pct >= 50 ? '⭐' : '📖'}
        </div>
        <div>
          <h4 className="text-base font-black text-slate-900 dark:text-white">
            {copy.yourScore} {score} {copy.of} {total}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{message}</p>
        </div>

        {submitting && (
          <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{copy.saving}</p>
        )}

        {submitError && (
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-200 flex items-center justify-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {!submitting && !submitError && submission && (
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-200 inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {submission.status === 'graded'
                ? copy.gradedApproved
                : copy.sent}
            </span>
          </div>
        )}

        {!isGraded && (
          <div>
            <button
              type="button"
              onClick={reset}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {copy.retryButton}
            </button>
          </div>
        )}
      </div>
    );
  }

  const question = questions[index];
  if (!question) {
    return null;
  }

  const isCorrect = selected !== null && selected === question.correctIndex;

  const choose = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    if (i === question.correctIndex) {
      setScore((s) => s + 1);
    }
    setAnswers((prev) => [
      ...prev.filter((a) => a.question_id !== question.id),
      { question_id: question.id, selected_index: i },
    ]);
  };

  const next = () => {
    if (index + 1 < total) {
      setIndex((v) => v + 1);
      setSelected(null);
    } else {
      void handleFinish(answers);
    }
  };

  return (
    <div dir={locale ? (locale === 'ar' ? 'rtl' : 'ltr') : undefined} className="space-y-4">
      {submission && submission.status === 'submitted' && (
        <div className="px-3 py-2 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
          {copy.previous}
        </div>
      )}

      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
        <span>
          {copy.question} {index + 1} {copy.of} {total}
        </span>
        <span>{copy.scoreLabel} {score}</span>
      </div>

      <p className="text-sm font-extrabold text-slate-900 dark:text-white leading-6">{question.prompt}</p>

      <div className="grid gap-2">
        {question.options.map((opt, i) => {
          const isSelected = selected === i;
          const isRight = i === question.correctIndex;
          let cls =
            'border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-500';
          if (selected !== null) {
            if (isRight) {
              cls =
                'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300';
            } else if (isSelected) {
              cls = 'border-red-400 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-300';
            } else {
              cls = 'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 opacity-60';
            }
          }
          return (
            <button
              key={`opt-${i}`}
              type="button"
              onClick={() => choose(i)}
              disabled={selected !== null}
              className={`flex items-center justify-between gap-3 text-right text-xs font-bold rounded-xl border px-4 py-3 transition-colors ${cls} ${selected !== null ? 'cursor-default' : 'cursor-pointer'}`}
            >
              <span dir={locale && /[<>]/.test(opt) ? 'ltr' : undefined}>{opt}</span>
              {selected !== null && isRight ? (
                <Check className="w-4 h-4 shrink-0 text-emerald-500" />
              ) : selected !== null && isSelected ? (
                <X className="w-4 h-4 shrink-0 text-red-500" />
              ) : null}
            </button>
          );
        })}
      </div>

      {selected !== null ? (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs leading-5 space-y-1 ${
            isCorrect
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20'
              : 'border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20'
          }`}
        >
          <p
            className={`font-black ${isCorrect ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}
          >
            {isCorrect ? copy.right : copy.wrong}
          </p>
          <p className="text-slate-700 dark:text-slate-300">{question.explanation}</p>
          <button
            type="button"
            onClick={next}
            className="mt-1 inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            {index + 1 < total ? copy.next : copy.finish}
          </button>
        </div>
      ) : null}
    </div>
  );
}
