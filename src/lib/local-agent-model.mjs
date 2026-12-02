const stopWords = new Set([
  "about", "after", "also", "and", "are", "before", "can", "could", "does",
  "for", "from", "have", "help", "into", "its", "make", "need", "our",
  "please", "that", "the", "their", "then", "this", "use", "using", "want",
  "was", "what", "when", "where", "which", "will", "with", "would", "you", "your",
]);

/** @param {string} text */
export function tokenizeDraft(text) {
  const words = text.slice(0, 4000).normalize("NFKC").toLowerCase().match(/[a-z][a-z0-9-]{1,}/g) ?? [];
  return [...new Set(words.filter((word) => !stopWords.has(word)))];
}

/**
 * Score a draft with multinomial naïve Bayes and abstain on weak signals.
 * @param {{classes: {id: string, total: number}[], vocabulary: Record<string, number[]>}} model
 * @param {string} text
 * @returns {string | null}
 */
export function suggestLocalAgent(model, text) {
  const tokenCounts = tokenizeDraft(text)
    .filter((token) => Object.hasOwn(model.vocabulary, token))
    .map((token) => model.vocabulary[token]);
  if (tokenCounts.length < 2) return null;

  const vocabularySize = Object.keys(model.vocabulary).length;
  const ranked = model.classes.map(({ id, total }, index) => ({
    id,
    score: tokenCounts.reduce((score, counts) => score + Math.log((counts[index] + 1) / (total + vocabularySize)), 0),
  })).sort((first, second) => second.score - first.score);

  const [best, runnerUp] = ranked;
  return best.score - runnerUp.score >= Math.log(3) ? best.id : null;
}
