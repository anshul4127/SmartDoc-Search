function normalize(value, max) {
  if (!max) return 0;
  return value / max;
}

function rankDocuments(candidates, docsById, queryTermFreq, maxValues) {
  return candidates
    .map(({ docId, tf }) => {
      const doc = docsById[docId];
      if (!doc) return null;

      const titleMatch = queryTermFreq.some((term) =>
        doc.title.toLowerCase().includes(term)
      )
        ? 1
        : 0;

      const score =
        0.5 * normalize(tf, maxValues.maxTf) +
        0.2 * titleMatch +
        0.1 * normalize(doc.views, maxValues.maxViews) +
        0.1 * normalize(doc.likes, maxValues.maxLikes) +
        0.1 * normalize(new Date(doc.uploadedAt).getTime(), maxValues.maxDate);

      return { doc, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);
}

module.exports = { rankDocuments };