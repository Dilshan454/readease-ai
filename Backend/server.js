const express = require("express");
const cors = require("cors");
require("dotenv").config({ path: require("path").join(__dirname, ".env") });
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const protectedRoutes = require("./routes/protectedRoutes");
const readingSettingsRoutes = require("./routes/readingSettingsRoutes");
const lessonRoutes = require("./routes/lessonRoutes");
const exerciseRoutes = require("./routes/exerciseRoutes");
const progressRoutes = require("./routes/progressRoutes");
const aiRoutes = require("./routes/aiRoutes");
const phoneticRoutes = require("./routes/phoneticRoutes");
const gamificationRoutes = require("./routes/gamificationRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");
const gameRoutes = require("./routes/gameRoutes");

const textExtractionRoutes = require("./routes/textExtractionRoutes");
const languageRoutes = require("./routes/languageRoutes");
const documentRoutes = require('./routes/documentRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api", protectedRoutes);
app.use("/api/reading-settings", readingSettingsRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/exercises", exerciseRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/phonetic", phoneticRoutes);
app.use("/api/gamification", gamificationRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/games", gameRoutes); 

app.use("/api/text-extraction", textExtractionRoutes);
app.use("/api/language", languageRoutes);
app.use('/api/documents', documentRoutes);

app.get("/", (req, res) => {
    res.json({ message: "Dyslexia Assistive App Backend is Running" });
});

app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
});

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);

    const status = error.status === 400 && error.type === "entity.parse.failed"
        ? 400
        : Number.isInteger(error.status) && error.status < 500
            ? error.status
            : 500;
    const message = status === 400 && error.type === "entity.parse.failed"
        ? "Invalid JSON request body"
        : status === 500
            ? "Internal server error"
            : error.message;

    if (status === 500) console.error("Request failed:", error.message);
    res.status(status).json({ message });
});

const startServer = async () => {
    try {
        await connectDB();
        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exitCode = 1;
    }
};

startServer();
