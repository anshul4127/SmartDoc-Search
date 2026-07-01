const Fuse = require("fuse.js");

function fuzzySearchDocuments(query, documents) {
  const fuse = new Fuse(documents, {
    keys: ["title", "content"],
    threshold: 0.4,
    distance: 200,
    ignoreLocation: true,
    includeScore: true
  });
  return fuse.search(query).map((result) => ({
    doc: result.item,
    score: 1 - result.score
  }));
}

module.exports = { fuzzySearchDocuments };