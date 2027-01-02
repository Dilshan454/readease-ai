const { generateText } = require("./geminiService");

const generatePhonetic = async (word) => {
    const prompt = `
Provide phonetic assistance for the following word
for a learner with dyslexia.

Word:
${JSON.stringify(word)}

Rules:
- Give the IPA pronunciation.
- Break the word into simple syllables.
- Give an easy-to-read pronunciation guide.
- Use simple English.
- Do not give any extra explanation.
- Return only valid JSON.

Return the result in this exact JSON format:

{
    "word": "the original word",
    "phonetic": "IPA pronunciation",
    "syllables": "syllable breakdown",
    "pronunciation": "easy pronunciation guide"
}
`;

    const output = await generateText(prompt);

    const cleanedOutput = output
        .replace(/```json|```/gi, "")
        .trim();

    const result = JSON.parse(cleanedOutput);

    if (
        !result ||
        typeof result.word !== "string" ||
        typeof result.phonetic !== "string" ||
        typeof result.syllables !== "string" ||
        typeof result.pronunciation !== "string"
    ) {
        throw new Error("Invalid phonetic response");
    }

    return result;
};

module.exports = {
    generatePhonetic
};