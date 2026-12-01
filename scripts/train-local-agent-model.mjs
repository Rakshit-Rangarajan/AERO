import { readFileSync, writeFileSync } from "node:fs";
import { suggestLocalAgent, tokenizeDraft } from "../src/lib/local-agent-model.mjs";

const examples = JSON.parse(readFileSync(new URL("./local-agent-examples.json", import.meta.url), "utf8"));
const classes = Object.keys(examples.training).sort().map((id) => ({ id, total: 0 }));
const words = new Map();

for (const [index, category] of classes.entries()) {
  for (const text of examples.training[category.id]) {
    for (const word of tokenizeDraft(text)) {
      if (!words.has(word)) words.set(word, Array(classes.length).fill(0));
      words.get(word)[index] += 1;
      category.total += 1;
    }
  }
}

const vocabulary = Object.fromEntries([...words].sort(([left], [right]) => left < right ? -1 : Number(left > right)));
const model = { version: 1, classes, vocabulary };
const failures = examples.evaluation.filter(([text, expected]) => suggestLocalAgent(model, text) !== expected);
if (failures.length > 0) {
  for (const [text, expected] of failures) console.error({ text, expected, actual: suggestLocalAgent(model, text) });
  process.exitCode = 1;
} else {
  const target = new URL("../src/lib/local-agent-weights.json", import.meta.url);
  writeFileSync(target, JSON.stringify(model) + "\n");
  console.log(`Trained on ${Object.values(examples.training).flat().length} synthetic drafts. Matched all ${examples.evaluation.length} smoke cases.`);
}
