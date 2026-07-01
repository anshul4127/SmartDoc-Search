class TrieNode {
  constructor() {
    this.children = {};
    this.isEnd = false;
    this.topSuggestions = [];
  }
}

class Trie {
  constructor(maxSuggestions = 5) {
    this.root = new TrieNode();
    this.maxSuggestions = maxSuggestions;
  }

  insert(word, frequency = 1) {
    if (!word) return;
    let node = this.root;
    for (const ch of word) {
      if (!node.children[ch]) node.children[ch] = new TrieNode();
      node = node.children[ch];
      this._updateTopSuggestions(node, word, frequency);
    }
    node.isEnd = true;
  }

  _updateTopSuggestions(node, word, frequency) {
    const existing = node.topSuggestions.find((s) => s.word === word);
    if (existing) {
      existing.frequency = frequency;
    } else {
      node.topSuggestions.push({ word, frequency });
    }
    node.topSuggestions.sort((a, b) => b.frequency - a.frequency);
    node.topSuggestions = node.topSuggestions.slice(0, this.maxSuggestions);
  }

  search(prefix) {
    let node = this.root;
    for (const ch of prefix.toLowerCase()) {
      if (!node.children[ch]) return [];
      node = node.children[ch];
    }
    return node.topSuggestions.map((s) => s.word);
  }
}

module.exports = Trie;