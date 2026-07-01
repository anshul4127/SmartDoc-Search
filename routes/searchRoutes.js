const express = require("express");
const { autocomplete, search } = require("../controllers/searchController");

const router = express.Router();
router.get("/autocomplete", autocomplete);
router.get("/", search);

module.exports = router;