const express = require("express");
const multer = require("multer");
const authMiddleware = require("../middleware/auth");
const {
  uploadDocument,
  getDocument,
  listDocuments
} = require("../controllers/documentController");

const upload = multer({ dest: "uploads/" });
const router = express.Router();

router.post("/upload", authMiddleware, upload.single("file"), uploadDocument);
router.get("/:id", authMiddleware, getDocument);
router.get("/", authMiddleware, listDocuments);

module.exports = router;