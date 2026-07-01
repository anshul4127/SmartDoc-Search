require("dotenv").config();
const express = require("express");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const documentRoutes = require("./routes/documentRoutes");
const searchRoutes = require("./routes/searchRoutes");
const { rebuildIndexesFromDB } = require("./utils/indexManager");

const app = express();
app.use(express.json());
app.use(express.static("public"));

app.use("/api/auth", authRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/search", searchRoutes);

const PORT = process.env.PORT || 5000;

connectDB().then(async () => {
  await rebuildIndexesFromDB();
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});