const fs = require("fs");
const Document = require("../models/Document");
const { extractText } = require("../utils/textExtractor");
const { indexDocument, removeDocumentFromIndex } = require("../utils/indexManager");

async function uploadDocument(req, res) {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const content = await extractText(req.file.path, req.file.mimetype);
    const doc = await Document.create({
      title: req.body.title || req.file.originalname,
      fileType: req.file.mimetype,
      content,
      ownerId: req.userId
    });

    indexDocument(doc);
    fs.unlinkSync(req.file.path);

    res.status(201).json({ message: "Document uploaded and indexed", docId: doc._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function getDocument(req, res) {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Document not found" });
    doc.views += 1;
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function listDocuments(req, res) {
  const docs = await Document.find({ ownerId: req.userId }).select(
    "title fileType uploadedAt views likes"
  );
  res.json(docs);
}

module.exports = { uploadDocument, getDocument, listDocuments };