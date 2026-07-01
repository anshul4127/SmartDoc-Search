const Document = require("../models/Document");
const Trie = require("./trie");
const InvertedIndex = require("./invertedIndex");
const { tokenize } = require("./tokenizer");

const trie = new Trie();
const invertedIndex = new InvertedIndex();

async function rebuildIndexesFromDB() {
  const docs = await Document.find({});
  docs.forEach((doc) => indexDocument(doc));
  console.log(`Indexed ${docs.length} documents on startup`);
}

function indexDocument(doc) {
  const tokens = tokenize(doc.content);
  invertedIndex.addDocument(doc._id.toString(), tokens);

  const titleTokens = tokenize(doc.title);
  titleTokens.forEach((word) => trie.insert(word));
  tokens.slice(0, 50).forEach((word) => trie.insert(word));
}

function removeDocumentFromIndex(docId) {
  invertedIndex.removeDocument(docId.toString());
}

module.exports = {
  trie,
  invertedIndex,
  rebuildIndexesFromDB,
  indexDocument,
  removeDocumentFromIndex
};