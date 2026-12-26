export type AnswerLetter = "A" | "B" | "C" | "D";

interface StoredQuestion {
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: AnswerLetter;
}

/** The database stores the correct answer as a letter; the quiz compares option text. */
export function getCorrectOptionText(q: StoredQuestion): string {
  return { A: q.optionA, B: q.optionB, C: q.optionC, D: q.optionD }[q.correctAnswer];
}

export function calculateScore(
  questions: { correctAnswer: string }[],
  answers: Record<number, string>
): number {
  return questions.filter((q, idx) => answers[idx] === q.correctAnswer).length;
}
