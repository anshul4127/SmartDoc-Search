class InvertedIndex {
  constructor() {
    this.index = new Map();
  }

  addDocument(docId, tokens) {
    const termFrequency = {};
    tokens.forEach((term, position) => {
      if (!termFrequency[term]) termFrequency[term] = { tf: 0, positions: [] };
      termFrequency[term].tf += 1;
      termFrequency[term].positions.push(position);
    });

    for (const term in termFrequency) {
      if (!this.index.has(term)) {
        this.index.set(term, new Map());
      }
      this.index.get(term).set(docId, termFrequency[term]);
    }
  }

  removeDocument(docId) {
    for (const postings of this.index.values()) {
      postings.delete(docId);
    }
  }

  getPostings(term) {
    const postings = this.index.get(term.toLowerCase());
    if (!postings) return [];
    return Array.from(postings.entries()).map(([docId, data]) => ({
      docId,
      tf: data.tf,
      positions: data.positions
    }));
  }

  search(terms) {
    const scoreMap = new Map();
    terms.forEach((term) => {
      const postings = this.getPostings(term);
      postings.forEach(({ docId, tf }) => {
        scoreMap.set(docId, (scoreMap.get(docId) || 0) + tf);
      });
    });
    return scoreMap;
  }
}

module.exports = InvertedIndex;