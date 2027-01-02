const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Lesson = require("../models/Lesson");

const DEFAULT_CREATED_BY = new mongoose.Types.ObjectId(
  "000000000000000000000001"
);

const MATERIAL_DIR = path.join(__dirname, "../uploads/learning-material");

const dyslexiaLessons = [
  {
    title: "Letter Flip Fix: b, d, p, and q",
    description:
      "Stop mixing up look-alike letters using simple bat-and-ball and direction cues.",
    content: [
      "Goal: Tell b, d, p, and q apart without slowing down.",
      "",
      "Step 1 - Use a body cue:",
      "b = bat then ball (stick on the left, curve right).",
      "d = drum then stick (curve left, stick on the right).",
      "",
      "Step 2 - Read in short pairs:",
      "bed | bad | dig | lid | dip | pod.",
      "",
      "Step 3 - Read aloud once:",
      "Point under each letter with one finger. If a letter flips, pause 1 second and say the sound.",
    ].join("\n"),
    language: "English",
    createdBy: DEFAULT_CREATED_BY,
  },
  {
    title: "Syllable Clapping & Chunking",
    description:
      "Break long, intimidating words into small beats so decoding feels manageable.",
    content: [
      "Goal: Read long words in 2 or 3 small chunks instead of guessing.",
      "",
      "Rule: Every syllable needs one vowel sound.",
      "",
      "Practice chunks:",
      "fan - tas - tic -> fantastic",
      "re - mem - ber -> remember",
      "di - rec - tion -> direction",
      "",
      "Quick check:",
      "Cover the second half with a card, read the first chunk, then slide the card across.",
    ].join("\n"),
    language: "English",
    createdBy: DEFAULT_CREATED_BY,
  },
  {
    title: "Sight Words Without Guessing",
    description:
      "Build instant recognition for high-frequency glue words that trip up readers.",
    content: [
      "Goal: Recognize common words (said, because, where, through) on sight.",
      "",
      "Why they feel hard:",
      "They do not follow basic phonics rules every time.",
      "",
      "3-step drill:",
      "1. Hear the word (or use Text-to-Speech).",
      "2. Trace the tricky part (for example, 'ai' in said).",
      "3. Use it in one short line: 'She said the bus is here.'",
    ].join("\n"),
    language: "English",
    createdBy: DEFAULT_CREATED_BY,
  },
  {
    title: "Silent Letters & Sound Traps",
    description:
      "Spot quiet letters like kn-, wr-, and -mb early so spelling and reading match.",
    content: [
      "Goal: Notice silent partners before you speak a word.",
      "",
      "Common patterns:",
      "kn- (knee, knock, knot) -> only the n sound is spoken.",
      "wr- (write, wrap, wrist) -> only the r sound is spoken.",
      "-mb (comb, lamb, thumb) -> the b stays quiet at the end.",
      "",
      "Mini check:",
      "Read slowly: 'Wrap the lamb gently with a warm cloth.'",
    ].join("\n"),
    language: "English",
    createdBy: DEFAULT_CREATED_BY,
  },
  {
    title: "Calm Reading: One Line at a Time",
    description:
      "Reduce eye skipping and fatigue with spacing, ruler tracking, and 1-line summaries.",
    content: [
      "Goal: Keep your place and remember what you just read.",
      "",
      "Setup before reading:",
      "Use wider line spacing, a ruler/index card under the line, and short 2-minute blocks.",
      "",
      "Sample lines:",
      "Line 1: Sam packed a snack and his headphones.",
      "Line 2: He picked a quiet seat near the window.",
      "Line 3: After two pages, he closed his eyes for ten seconds.",
      "",
      "Recall prompt:",
      "In 5 words or fewer, what did Sam do?",
    ].join("\n"),
    language: "English",
    createdBy: DEFAULT_CREATED_BY,
  },
];

function loadMaterialLessons() {
  if (!fs.existsSync(MATERIAL_DIR)) {
    return [];
  }

  const files = fs
    .readdirSync(MATERIAL_DIR)
    .filter((file) => /\.(txt|md)$/i.test(file));

  return files.map((file) => {
    const fullPath = path.join(MATERIAL_DIR, file);
    const raw = fs.readFileSync(fullPath, "utf8").trim();
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

    const title =
      lines[0]?.replace(/^#+\s*/, "") ||
      path.basename(file, path.extname(file));

    const description =
      lines[1] || `Imported from uploads/learning-material/${file}`;

    return {
      title,
      description,
      content: raw || description,
      language: "English",
      createdBy: DEFAULT_CREATED_BY,
    };
  });
}

async function ensureSeededLessons() {
  const folderLessons = loadMaterialLessons();
  const allLessons = [...dyslexiaLessons, ...folderLessons];

  let insertedCount = 0;

  for (const lesson of allLessons) {
    const result = await Lesson.updateOne(
      { title: lesson.title },
      { $setOnInsert: lesson },
      { upsert: true }
    );
    if (result.upsertedCount > 0) {
      insertedCount += 1;
    }
  }

  if (insertedCount > 0) {
    console.log(`Synced ${insertedCount} new lesson(s) into MongoDB.`);
  }
}

module.exports = ensureSeededLessons;