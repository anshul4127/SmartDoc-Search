const Document = require("../models/Document");
const { tokenize } = require("../utils/tokenizer");
const { trie, invertedIndex } = require("../utils/indexManager");
const { rankDocuments } = require("../utils/ranker");
const { fuzzySearchDocuments } = require("../utils/fuzzySearch");

async function autocomplete(req, res) {
  const prefix = (req.query.q || "").toLowerCase();
  if (!prefix) return res.json([]);
  const suggestions = trie.search(prefix);
  res.json(suggestions);
}

async function search(req, res) {
  try {
    const query = req.query.q || "";
    const terms = tokenize(query);
    if (terms.length === 0) return res.json({ results: [] });

    const scoreMap = invertedIndex.search(terms);
    const candidates = Array.from(scoreMap.entries()).map(([docId, tf]) => ({
      docId,
      tf
    }));

    let results = [];

    if (candidates.length > 0) {
      const docs = await Document.find({
        _id: { $in: candidates.map((c) => c.docId) }
      });
      const docsById = {};
      docs.forEach((d) => (docsById[d._id.toString()] = d));

      const maxValues = {
        maxTf: Math.max(...candidates.map((c) => c.tf), 1),
        maxViews: Math.max(...docs.map((d) => d.views), 1),
        maxLikes: Math.max(...docs.map((d) => d.likes), 1),
        maxDate: Math.max(...docs.map((d) => new Date(d.uploadedAt).getTime()), 1)
      };

      results = rankDocuments(candidates, docsById, terms, maxValues).map((r) => ({
        id: r.doc._id,
        title: r.doc.title,
        score: r.score,
        snippet: r.doc.content.slice(0, 200)
      }));
    }

    if (results.length === 0) {
      const allDocs = await Document.find({});
      const fuzzyResults = fuzzySearchDocuments(query, allDocs);
      results = fuzzyResults.map((r) => ({
        id: r.doc._id,
        title: r.doc.title,
        score: r.score,
        snippet: r.doc.content.slice(0, 200),
        fuzzy: true
      }));
    }

    res.json({ results });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { autocomplete, search };