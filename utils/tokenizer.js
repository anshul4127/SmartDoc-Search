const STOPWORDS = new Set([
  "the","is","at","which","on","a","an","and","or","of","to","in","for",
  "with","this","that","it","as","are","was","be","by","from","but"
]);

function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((word) => !STOPWORDS.has(word) && word.length > 1);
}

module.exports = { tokenize };