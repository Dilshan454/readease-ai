import React, { useState, useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  AppState,
  Platform,
  Modal,
} from "react-native";

import { useRouter } from "expo-router";
import * as Speech from "expo-speech";
import * as DocumentPicker from "expo-document-picker";
import { useLanguage } from "@/context/LanguageContext";
import { API_BASE_URL } from "@/constants/api";

const ALLOWED_EXTENSIONS = [
  ".pdf",
  ".txt",
  ".doc",
  ".docx",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
];

type UploadedFileMeta = {
  name: string;
  sizeKB: number;
  chars: number;
};

const isAllowedFile = (name = "", mime = "") => {
  const lowerName = name.toLowerCase();
  const extMatch = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const mimeMatch =
    mime === "application/pdf" ||
    mime === "text/plain" ||
    mime === "application/msword" ||
    mime ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mime.startsWith("image/");
  return extMatch || mimeMatch;
};

export default function ReadingScreen() {
  const router = useRouter();
  const { language } = useLanguage();

  const [fontSize, setFontSize] = useState(20);
  const [lineSpacing, setLineSpacing] = useState(10);
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [readingBackground, setReadingBackground] = useState("#FFFFFF");

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSpeed, setSpeechSpeed] = useState(0.85);
  const [pastedText, setPastedText] = useState("");
  const [uploadedText, setUploadedText] = useState("");
  const [selectedFileName, setSelectedFileName] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const [uploadedMeta, setUploadedMeta] = useState<UploadedFileMeta | null>(null);

  const [summaryText, setSummaryText] = useState("");
  const [isSummarizing, setIsSummarizing] = useState(false);
  

  const [phoneticVisible, setPhoneticVisible] = useState(false);
  const [phoneticWord, setPhoneticWord] = useState("");
  const [phoneticLoading, setPhoneticLoading] = useState(false);
  const [phoneticError, setPhoneticError] = useState("");
  const [isPronouncing, setIsPronouncing] = useState(false);
  const pronunciationRef = useRef<symbol | null>(null);
  const [isPracticingSyllables, setIsPracticingSyllables] = useState(false);
  const syllableTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [phoneticResult, setPhoneticResult] = useState<{
    word: string;
    phonetic: string;
    syllables: string;
    pronunciation: string;
  } | null>(null);

  useEffect(() => {
  const stopSpeech = () => {
    pronunciationRef.current = null;
    if (syllableTimerRef.current !== null) {
      clearTimeout(syllableTimerRef.current);
      syllableTimerRef.current = null;
    }
    setIsPracticingSyllables(false);
    setIsPronouncing(false);
    void Speech.stop().catch(console.error);
    setIsSpeaking(false);
  };

  const subscription = AppState.addEventListener(
    "change",
    (nextAppState) => {
      if (nextAppState !== "active") {
        stopSpeech();
      }
    }
  );


  const handleVisibilityChange = () => {
    if (document.hidden) {
      stopSpeech();
    }
  };

  if (Platform.OS === "web") {
    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );
  }

  return () => {
    pronunciationRef.current = null;
    if (syllableTimerRef.current !== null) {
      clearTimeout(syllableTimerRef.current);
      syllableTimerRef.current = null;
    }
    subscription.remove();

    if (Platform.OS === "web") {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    }

    void Speech.stop().catch(console.error);
  };
}, []);

  const getText = () => {
    if (language === "tamil") {
      return "வாசிப்பு என்பது புதிய விஷயங்களை அறிந்து கொள்வதற்கான ஒரு சிறந்த வழியாகும். தினமும் சிறிது நேரம் வாசிப்பதன் மூலம் உங்கள் சொற்களஞ்சியத்தையும் புரிந்துகொள்ளும் திறனையும் மேம்படுத்தலாம்.";
    }

    if (language === "sinhala") {
      return "කියවීම නව දේවල් ඉගෙන ගැනීමට හොඳ ක්‍රමයකි. සෑම දිනකම සුළු වේලාවක් කියවීමෙන් ඔබේ වචන මාලාව සහ අවබෝධතා හැකියාව වැඩිදියුණු කරගත හැකිය.";
    }

    return "Reading is a great way to learn new things. By reading a little every day, you can improve your vocabulary and understanding.";
  };

  const getCurrentReadingText = () => {
    const suppliedText = pastedText.trim() || uploadedText.trim();
    return suppliedText || getText();
  };

  const getSpeechLanguage = () => {
    if (language === "tamil") {
      return "ta-IN";
    }

    if (language === "sinhala") {
      return "si-LK";
    }

    return "en-US";
  };

  const handlePickAndExtractFile = async () => {
    setUploadError("");
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "text/plain",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "image/*",
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.length) return;
      const file = result.assets[0];

      if (!isAllowedFile(file.name, file.mimeType)) {
        setUploadError(getLabel("Please select a PDF, TXT, DOC/DOCX, or image file.", "PDF, TXT, DOC/DOCX அல்லது படக் கோப்பைத் தேர்ந்தெடுக்கவும்.", "PDF, TXT, DOC/DOCX හෝ පින්තූර ගොනුවක් තෝරන්න."));
        Alert.alert(
          getLabel("Unsupported file", "ஆதரிக்கப்படாத கோப்பு", "සහාය නොදක්වන ගොනුවක්"),
          getLabel(
            "Please select a PDF, TXT, DOC/DOCX, or image file.",
            "PDF, TXT, DOC/DOCX அல்லது படக் கோப்பைத் தேர்ந்தெடுக்கவும்.",
            "PDF, TXT, DOC/DOCX හෝ පින්තූර ගොනුවක් තෝරන්න."
          )
        );
        return;
      }

      const maxBytes = 10 * 1024 * 1024;
      if (file.size && file.size > maxBytes) {
        setUploadError(
          getLabel(
            "File is too large. Maximum size is 10 MB.",
            "கோப்பு மிகப் பெரியது. அதிகபட்ச அளவு 10 MB.",
            "ගොනුව විශාල වැඩියි. උපරිම ප්‍රමාණය 10 MB."
          )
        );

        return;
      }

      const token = await AsyncStorage.getItem("authToken");
      if (!token) {
        throw new Error("Please login again.");
      }

      setIsExtracting(true);
      await Speech.stop();
      setIsSpeaking(false);

      const safeName = file.name || "reading-upload.txt";
      const safeType =
        file.mimeType ||
        (safeName.toLowerCase().endsWith(".pdf")
          ? "application/pdf"
          : safeName.toLowerCase().endsWith(".docx")
            ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            : safeName.toLowerCase().endsWith(".txt")
              ? "text/plain"
              : "application/octet-stream");

      const formData = new FormData();

      if (Platform.OS === "web") {
        const assetWithFile = file as DocumentPicker.DocumentPickerAsset & { file?: File };
        if (assetWithFile.file) {
          formData.append("file", assetWithFile.file, safeName);
        } else {
          const blobRes = await fetch(file.uri);
          const blob = await blobRes.blob();
          formData.append("file", blob, safeName);
        }
      } else {
        const normalizedUri =
          file.uri.startsWith("file://") || file.uri.startsWith("content://")
            ? file.uri
            : `file://${file.uri}`;

        formData.append("file", {
          uri: normalizedUri,
          name: safeName,
          type: safeType,
        } as any);
      }

      const response = await fetch(`${API_BASE_URL}/api/text-extraction/extract`, {
        method: "POST",
        body: formData,
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const rawBody = await response.text();
      let data: any = {};
      try {
        data = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        throw new Error(`Server returned non-JSON (${response.status})`);
      }

      if (!response.ok) {
        throw new Error(data.message || `Text extraction failed (${response.status})`);
      }

      const extracted =
        typeof data.text === "string"
          ? data.text.replace(/\r\n/g, "\n").trim()
          : "";

      if (!extracted) {
        setUploadError(getLabel("No readable text found. Try a document containing selectable text or a clearer image.", "வாசிக்கக்கூடிய உரை கிடைக்கவில்லை. தெளிவான படத்தை அல்லது உரை உள்ள ஆவணத்தை முயற்சிக்கவும்.", "කියවිය හැකි පාඨයක් හමු වුණේ නැහැ. පැහැදිලි පින්තූරයක් හෝ පාඨය ඇති ලේඛනයක් උත්සාහ කරන්න."));
        Alert.alert(
          getLabel("No text found", "உரை கிடைக்கவில்லை", "පාඨයක් හමු වුණේ නැහැ"),
          getLabel(
            "Try a clearer image or a document that contains selectable text.",
            "தெளிவான படத்தை அல்லது உரை உள்ள ஆவணத்தை முயற்சிக்கவும்.",
            "වඩා පැහැදිලි පින්තූරයක් හෝ text තිබෙන ලේඛනයක් උත්සාහ කරන්න."
          )
        );
        return;
      }

      setUploadedText(extracted);
      setPastedText("");
      setSelectedFileName(safeName);
      setUploadedMeta({
        name: safeName,
        sizeKB: file.size ? Math.max(1, Math.round(file.size / 1024)) : 0,
        chars: extracted.length,
      });

      Alert.alert(
        getLabel("Uploaded & ready", "பதிவேற்றப்பட்டது", "Upload වුණා & සූදානම්"),
        `${safeName} (${extracted.length} chars)`
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setUploadError(message);
      Alert.alert(
        getLabel("Could not read file", "கோப்பைப் படிக்க முடியவில்லை", "ගොනුව කියවිය නොහැක"),
        `${message}\n\n${getLabel(
          "Check backend /api/text-extraction/extract and EXPO_PUBLIC_API_URL.",
          "Backend மற்றும் EXPO_PUBLIC_API_URL சரிபார்க்கவும்.",
          "Backend route එක සහ EXPO_PUBLIC_API_URL පරීක්ෂා කරන්න."
        )}`
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleGenerateSummary = async () => {
    const textToSummarize = getCurrentReadingText();
    if (!textToSummarize) return;

    try {
      setIsSummarizing(true);
      const response = await fetch(`${API_BASE_URL}/api/documents/summarize`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: textToSummarize }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Summarization failed");

      setSummaryText(data.summary || "");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      Alert.alert(
        getLabel("Summarization Error", "சுருக்கம் தோல்வி", "සාරාංශ කිරීම අසාර්ථකයි"),
        message
      );
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleReadAloud = async () => {
    const text = getCurrentReadingText();

    if (isSpeaking) {
      await Speech.stop();
      setIsSpeaking(false);
      return;
    }

    const desiredLang = getSpeechLanguage();
    let chosenLang = desiredLang;

    try {
      const voices = await Speech.getAvailableVoicesAsync();
      const hasLang = voices.some((v) =>
        v.language?.toLowerCase().startsWith(desiredLang.slice(0, 2).toLowerCase())
      );
      if (!hasLang) {
        chosenLang = "en-US";
      }
    } catch {
      chosenLang = desiredLang;
    }

    setIsSpeaking(true);

    Speech.speak(text, {
      language: chosenLang,
      rate: speechSpeed,
      pitch: 1.0,
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleSpeedChange = async (speed: number) => {
    setSpeechSpeed(speed);

    // If speech is currently playing,
    // stop it and restart using the new speed.
    if (isSpeaking) {
      await Speech.stop();
      setIsSpeaking(false);
    }
  };

  const getSpeedLabel = () => {
    if (speechSpeed === 0.3) {
      return getLabel("Slow", "மெதுவாக", "මන්දගාමී");
    }

    if (speechSpeed === 1.1) {
      return getLabel("Fast", "வேகமாக", "වේගවත්");
    }

    return getLabel("Medium", "நடுத்தரம்", "මධ්‍යම");
  };

  const getTitle = () => {
    if (language === "tamil") {
      return "இன்றைய வாசிப்பு";
    }

    if (language === "sinhala") {
      return "අද කියවීම";
    }

    return "Today's Reading";
  };

  const getDescription = () => {
    if (language === "tamil") {
      return "உங்கள் வசதிக்கேற்ப உரையை மாற்றி வாசிக்கலாம்.";
    }

    if (language === "sinhala") {
      return "ඔබේ පහසුව අනුව පෙළ වෙනස් කර කියවන්න.";
    }

    return "Customize the text to make reading more comfortable.";
  };

  const getLabel = (
    english: string,
    tamil: string,
    sinhala: string
  ) => {
    if (language === "tamil") {
      return tamil;
    }

    if (language === "sinhala") {
      return sinhala;
    }

    return english;
  };

  const decreaseFont = () => {
    if (fontSize > 14) {
      setFontSize(fontSize - 2);
    }
  };

  const increaseFont = () => {
    if (fontSize < 30) {
      setFontSize(fontSize + 2);
    }
  };

  const decreaseLineSpacing = () => {
    if (lineSpacing > 4) {
      setLineSpacing(lineSpacing - 2);
    }
  };

  const increaseLineSpacing = () => {
    if (lineSpacing < 18) {
      setLineSpacing(lineSpacing + 2);
    }
  };

  const decreaseLetterSpacing = () => {
    if (letterSpacing > 0) {
      setLetterSpacing(letterSpacing - 0.5);
    }
  };

  const increaseLetterSpacing = () => {
    if (letterSpacing < 4) {
      setLetterSpacing(letterSpacing + 0.5);
    }
  };

  // Phonetic assistance uses the existing protected backend API.
  const handleGeneratePhonetic = async () => {
    const word = phoneticWord.trim();

    setPhoneticError("");
    setPhoneticResult(null);

    if (!word || /\s/.test(word) || word.length > 100) {
      setPhoneticError("Please enter a single word.");
      return;
    }

    try {
      setPhoneticLoading(true);

      const token = await AsyncStorage.getItem("authToken");

      if (!token) {
        throw new Error("Please login again.");
      }

      const response = await fetch(
        `${API_BASE_URL}/api/phonetic/generate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ word }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Phonetic assistance failed.");
      }

      const result = data.result;

      if (
        !result ||
        typeof result.word !== "string" ||
        typeof result.phonetic !== "string" ||
        typeof result.syllables !== "string" ||
        typeof result.pronunciation !== "string"
      ) {
        throw new Error("Invalid pronunciation result.");
      }

      setPhoneticResult(result);
    } catch (error) {
      setPhoneticError(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setPhoneticLoading(false);
    }
  };

  const closePhonetic = () => {
    pronunciationRef.current = null;
    if (syllableTimerRef.current !== null) {
      clearTimeout(syllableTimerRef.current);
      syllableTimerRef.current = null;
    }
    setIsPracticingSyllables(false);
    setIsPronouncing(false);
    void Speech.stop().catch(console.error);
    setPhoneticVisible(false);
  };

  // Practice the AI-provided easy pronunciation one syllable at a time.
  const handlePracticeSyllables = () => {
    if (!phoneticResult || pronunciationRef.current) return;

    const guide = phoneticResult.pronunciation.trim();
    const writtenParts = phoneticResult.syllables
      .split(/\s*[-–—·•|.]\s*/)
      .map((part) => part.trim())
      .filter(Boolean);

    let parts = guide
      .split(/\s*[-–—·•|.]\s*/)
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean);

    // Some AI responses use spaces rather than hyphens.
    if (parts.length === 1 && writtenParts.length > 1) {
      const spacedParts = guide.toLowerCase().split(/\s+/).filter(Boolean);
      if (spacedParts.length === writtenParts.length) {
        parts = spacedParts;
      } else {
        setPhoneticError(
          "A separated pronunciation guide is unavailable. Please generate the word again."
        );
        return;
      }
    }

    if (!parts.length) {
      setPhoneticError("No syllable pronunciation guide is available.");
      return;
    }

    const playback = Symbol("syllable-practice");
    pronunciationRef.current = playback;
    setIsPronouncing(true);
    setIsPracticingSyllables(true);
    setPhoneticError("");

    let index = 0;

    const finish = () => {
      if (pronunciationRef.current !== playback) return;

      pronunciationRef.current = null;

      if (syllableTimerRef.current !== null) {
        clearTimeout(syllableTimerRef.current);
        syllableTimerRef.current = null;
      }

      setIsPracticingSyllables(false);
      setIsPronouncing(false);
    };

    const speakNextSyllable = () => {
      syllableTimerRef.current = null;

      if (pronunciationRef.current !== playback) return;

      if (index >= parts.length) {
        finish();
        return;
      }

      try {
        Speech.speak(parts[index], {
          language: "en-US",
          rate: 0.7,
          pitch: 1.0,
          onDone: () => {
            if (pronunciationRef.current !== playback) return;

            index++;

            if (index >= parts.length) {
              finish();
              return;
            }

            syllableTimerRef.current = setTimeout(speakNextSyllable, 500);
          },
          onStopped: finish,
          onError: (error) => {
            if (pronunciationRef.current !== playback) return;
            console.error("Syllable pronunciation error:", error);
            setPhoneticError("Could not pronounce the syllable.");
            finish();
          },
        });
      } catch (error) {
        if (pronunciationRef.current !== playback) return;
        console.error("Syllable pronunciation error:", error);
        setPhoneticError("Could not pronounce the syllable.");
        finish();
      }
    };

    speakNextSyllable();
  };

  return (
    <View style={styles.container}>
      {/* Header */}

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            void Speech.stop().catch(console.error);
            setIsSpeaking(false);

            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/home");
            }
          }}
        >
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>
            {getLabel(
              "Reading",
              "வாசிப்பு",
              "කියවීම"
            )}
          </Text>

          <Text style={styles.headerSubtitle}>
            {getLabel(
              "Reading Support",
              "வாசிப்பு உதவி",
              "කියවීමේ සහාය"
            )}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => setSettingsVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={getLabel("Reading Settings", "வாசிப்பு அமைப்புகள்", "කියවීමේ සැකසුම්")}
        >
          <Text style={styles.settingsIcon}>⚙️</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Intro */}

        <View style={styles.introSection}>
          <Text style={styles.title}>
            {getTitle()}
          </Text>

          <Text style={styles.description}>
            {getDescription()}
          </Text>
        </View>

        {/* Upload a document or paste text */}
        <View style={styles.inputCard}>
          <Text style={styles.inputTitle}>
            {getLabel("Upload or paste a paragraph", "ஒரு பத்தியைப் பதிவேற்றவும் அல்லது ஒட்டவும்", "ජේදයක් upload කරන්න හෝ paste කරන්න")}
          </Text>
          <Text style={styles.inputHint}>
            {getLabel(
              "Supported: PDF, DOCX, TXT and images (Max 10 MB)",
              "PDF, DOCX, TXT மற்றும் படங்கள் (அதிகபட்சம் 10 MB)",
              "PDF, DOCX, TXT සහ පින්තූර (උපරිම 10 MB)"
            )}
          </Text>
          <TouchableOpacity
            style={styles.uploadButton}
            activeOpacity={0.8}
            onPress={handlePickAndExtractFile}
            disabled={isExtracting}
          >
            {isExtracting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.uploadButtonText}>📎  {getLabel("Choose a file", "கோப்பைத் தேர்ந்தெடுக்கவும்", "ගොනුවක් තෝරන්න")}</Text>}
          </TouchableOpacity>
          {uploadError !== "" && (
            <Text
              style={{
                color: "#B42318",
                backgroundColor: "#FEE2E2",
                padding: 12,
                borderRadius: 10,
                marginTop: 8,
                fontSize: 13,
              }}
            >
              {uploadError}
            </Text>
          )}
          {uploadedMeta ? (
            <View style={styles.uploadedBadge}>
              <Text style={styles.uploadedBadgeTitle}>
                ✅ {getLabel("Uploaded & Ready", "பதிவேற்றப்பட்டது", "Upload වුණා")}
              </Text>
              <Text style={styles.uploadedBadgeMeta}>
                {uploadedMeta.name}
                {uploadedMeta.sizeKB ? ` • ${uploadedMeta.sizeKB} KB` : ""} • {uploadedMeta.chars} chars
              </Text>
              <TouchableOpacity
                style={styles.clearTextButton}
                onPress={() => {
                  setUploadedText("");
                  setUploadedMeta(null);
                  setUploadError("");
                  setSelectedFileName("");
                  setPastedText("");
                  setSummaryText("");

                  void Speech.stop().catch(console.error);
                  setIsSpeaking(false);
                }}
              >
                <Text style={styles.clearTextButtonText}>
                  {getLabel(
                    "Remove File",
                    "கோப்பை நீக்கவும்",
                    "ගොනුව ඉවත් කරන්න"
                  )}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
          <Text style={styles.orText}>{getLabel("OR paste text below", "அல்லது கீழே உரையை ஒட்டவும்", "නැතිනම් පහතින් text paste කරන්න")}</Text>
          <TextInput
            style={[styles.pasteInput, { fontSize: Math.min(fontSize, 24), lineHeight: Math.min(fontSize, 24) + lineSpacing, letterSpacing }]}
            value={pastedText}
            onChangeText={(value) => {
              setPastedText(value);
              if (value.trim()) {
                setUploadedText("");
                setSelectedFileName("");
                setUploadedMeta(null);
                setUploadError("");
              }
            }}
            placeholder={getLabel("Paste your paragraph here...", "உங்கள் பத்தியை இங்கே ஒட்டவும்...", "ඔබගේ ජේදය මෙතැන paste කරන්න...")}
            placeholderTextColor="#8A94A6"
            multiline
            textAlignVertical="top"
            accessibilityLabel={getLabel("Paragraph text input", "பத்தி உரை உள்ளீடு", "ජේද පෙළ ඇතුළත් කිරීම")}
          />
          {pastedText.trim() ? (
            <TouchableOpacity
              style={styles.clearTextButton}
              onPress={() => {
                setPastedText("");
                setUploadedText("");
                setSelectedFileName("");
                setSummaryText("");
                Speech.stop();
                setIsSpeaking(false);
                setUploadedMeta(null);
              }}
            >
              <Text style={styles.clearTextButtonText}>{getLabel("Clear uploaded/pasted text", "பதிவேற்றிய/ஒட்டிய உரையை அழிக்கவும்", "upload/paste කළ පාඨය ඉවත් කරන්න")}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Reading Card */}

        <View style={[styles.readingCard, { backgroundColor: readingBackground }]}>
          <View style={styles.lessonHeader}>
            <View style={styles.lessonBadge}>
              <Text style={styles.lessonBadgeText}>
                {uploadedMeta
                  ? getLabel("Uploaded File", "பதிவேற்றிய கோப்பு", "Upload කළ ගොනුව")
                  : pastedText.trim()
                  ? getLabel("Pasted Text", "ஒட்டிய உரை", "Paste කළ පාඨය")
                  : getLabel("Lesson 01", "பாடம் 01", "පාඩම 01")}
              </Text>
            </View>

            <Text style={styles.bookIcon}>📖</Text>
          </View>

          <Text
            style={[
              styles.readingText,
              {
                fontSize,
                lineHeight: fontSize + lineSpacing,
                letterSpacing,
              },
            ]}
          >
            {getCurrentReadingText()}
          </Text>

          {/* Read Aloud */}

          <TouchableOpacity
            style={[
              styles.readButton,
              isSpeaking && styles.stopButton,
            ]}
            activeOpacity={0.8}
            onPress={handleReadAloud}
          >
            <Text style={styles.readButtonIcon}>
              {isSpeaking ? "⏹️" : "🔊"}
            </Text>

            <Text style={styles.readButtonText}>
              {isSpeaking
                ? getLabel(
                    "Stop Reading",
                    "வாசிப்பை நிறுத்தவும்",
                    "කියවීම නවත්වන්න"
                  )
                : getLabel(
                    "Read Aloud",
                    "சத்தமாக வாசிக்கவும்",
                    "ශබ්දයෙන් කියවන්න"
                  )}
            </Text>
          </TouchableOpacity>

          {/* Speech Speed */}

          <View style={styles.speedSection}>
            <View style={styles.speedHeader}>
              <Text style={styles.speedTitle}>
                {getLabel(
                  "Reading Speed",
                  "வாசிப்பு வேகம்",
                  "කියවීමේ වේගය"
                )}
              </Text>

              <Text style={styles.speedValue}>
                {getSpeedLabel()}
              </Text>
            </View>

            <View style={styles.speedButtons}>
              <TouchableOpacity
                style={[
                  styles.speedButton,
                  speechSpeed === 0.3 &&
                    styles.selectedSpeedButton,
                ]}
                onPress={() =>
                  handleSpeedChange(0.3)
                }
              >
                <Text
                  style={[
                    styles.speedButtonText,
                    speechSpeed === 0.3 &&
                      styles.selectedSpeedText,
                  ]}
                >
                  🐢{" "}
                  {getLabel(
                    "Slow",
                    "மெது",
                    "මන්දගාමී"
                  )}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.speedButton,
                  speechSpeed === 0.85 &&
                    styles.selectedSpeedButton,
                ]}
                onPress={() =>
                  handleSpeedChange(0.85)
                }
              >
                <Text
                  style={[
                    styles.speedButtonText,
                    speechSpeed === 0.85 &&
                      styles.selectedSpeedText,
                  ]}
                >
                  ▶️{" "}
                  {getLabel(
                    "Medium",
                    "நடுத்தரம்",
                    "මධ්‍යම"
                  )}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.speedButton,
                  speechSpeed === 1.1 &&
                    styles.selectedSpeedButton,
                ]}
                onPress={() =>
                  handleSpeedChange(1.1)
                }
              >
                <Text
                  style={[
                    styles.speedButtonText,
                    speechSpeed === 1.1 &&
                      styles.selectedSpeedText,
                  ]}
                >
                  ⚡{" "}
                  {getLabel(
                    "Fast",
                    "வேகம்",
                    "වේගවත්"
                  )}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Phonetic Assistance */}

          <TouchableOpacity
            style={styles.phoneticButton}
            activeOpacity={0.8}
            onPress={() => {
              void Speech.stop().catch(console.error);
              setIsSpeaking(false);
              setPhoneticVisible(true);
            }}
            accessibilityRole="button"
          >
            <Text style={styles.phoneticIcon}>
              🗣️
            </Text>

            <Text style={styles.phoneticText}>
              {getLabel(
                "Phonetic Assistance",
                "ஒலிப்பு உதவி",
                "ශබ්ද උච්චාරණ සහාය"
              )}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Reading Tip */}

        <View style={styles.tipCard}>
          <Text style={styles.tipIcon}>
            💡
          </Text>

          <View style={styles.tipContent}>
            <Text style={styles.tipTitle}>
              {getLabel(
                "Reading Tip",
                "வாசிப்பு குறிப்பு",
                "කියවීමේ උපදෙස"
              )}
            </Text>

            <Text style={styles.tipText}>
              {getLabel(
                "Choose a font size and spacing that feels comfortable for you.",
                "உங்களுக்கு வசதியாக இருக்கும் எழுத்து அளவு மற்றும் இடைவெளியைத் தேர்ந்தெடுக்கவும்.",
                "ඔබට පහසු අකුරු ප්‍රමාණයක් සහ ඉඩක් තෝරන්න."
              )}
            </Text>
          </View>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* Reading Settings */}
      <Modal
        visible={settingsVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSettingsVisible(false)}
      >
        <View style={styles.settingsOverlay}>
          <View style={styles.settingsPanel} accessibilityViewIsModal>
            <Text style={styles.settingsTitle}>
              {getLabel("Reading Settings", "வாசிப்பு அமைப்புகள்", "කියවීමේ සැකසුම්")}
            </Text>

            <Text style={styles.previewLabel}>
              {getLabel("Live Preview", "நேரடி முன்னோட்டம்", "සජීවී පෙරදසුන")}
            </Text>

            <View style={[styles.previewCard, { backgroundColor: readingBackground }]}>
              <Text
                numberOfLines={3}
                style={[
                  styles.previewText,
                  {
                    fontSize,
                    lineHeight: fontSize + lineSpacing,
                    letterSpacing,
                  },
                ]}
              >
                {getCurrentReadingText()}
              </Text>
            </View>

            <ScrollView
              style={styles.settingsScroll}
              contentContainerStyle={styles.settingsScrollContent}
              showsVerticalScrollIndicator
            >
                {/* Reading Preferences */}

                <Text style={styles.sectionTitle}>
                  {getLabel(
                    "Reading Preferences",
                    "வாசிப்பு விருப்பங்கள்",
                    "කියවීමේ මනාප"
                  )}
                </Text>

                {/* Font Size */}

                <View style={styles.controlCard}>
                  <View style={styles.controlHeader}>
                    <View>
                      <Text style={styles.controlTitle}>
                        {getLabel(
                          "Font Size",
                          "எழுத்து அளவு",
                          "අකුරු ප්‍රමාණය"
                        )}
                      </Text>

                      <Text style={styles.controlValue}>
                        {fontSize}px
                      </Text>
                    </View>

                    <View style={styles.controlButtons}>
                      <TouchableOpacity
                        style={styles.controlButton}
                        onPress={decreaseFont}
                      >
                        <Text style={styles.controlButtonText}>
                          −
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.controlButton}
                        onPress={increaseFont}
                      >
                        <Text style={styles.controlButtonText}>
                          +
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                {/* Line Spacing */}

                <View style={styles.controlCard}>
                  <View style={styles.controlHeader}>
                    <View>
                      <Text style={styles.controlTitle}>
                        {getLabel(
                          "Line Spacing",
                          "வரி இடைவெளி",
                          "පේළි අතර ඉඩ"
                        )}
                      </Text>

                      <Text style={styles.controlValue}>
                        {lineSpacing}
                      </Text>
                    </View>

                    <View style={styles.controlButtons}>
                      <TouchableOpacity
                        style={styles.controlButton}
                        onPress={decreaseLineSpacing}
                      >
                        <Text style={styles.controlButtonText}>
                          −
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.controlButton}
                        onPress={increaseLineSpacing}
                      >
                        <Text style={styles.controlButtonText}>
                          +
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                {/* Letter Spacing */}

                <View style={styles.controlCard}>
                  <View style={styles.controlHeader}>
                    <View>
                      <Text style={styles.controlTitle}>
                        {getLabel(
                          "Letter Spacing",
                          "எழுத்து இடைவெளி",
                          "අකුරු අතර ඉඩ"
                        )}
                      </Text>

                      <Text style={styles.controlValue}>
                        {letterSpacing}
                      </Text>
                    </View>

                    <View style={styles.controlButtons}>
                      <TouchableOpacity
                        style={styles.controlButton}
                        onPress={decreaseLetterSpacing}
                      >
                        <Text style={styles.controlButtonText}>
                          −
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.controlButton}
                        onPress={increaseLetterSpacing}
                      >
                        <Text style={styles.controlButtonText}>
                          +
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                {/* Background */}

                <Text style={styles.sectionTitle}>
                  {getLabel(
                    "Reading Background",
                    "வாசிப்பு பின்னணி",
                    "කියවීමේ පසුබිම"
                  )}
                </Text>

                <View style={styles.backgroundCard}>
                  <TouchableOpacity
                    style={[
                      styles.backgroundOption,
                      styles.whiteBackground,
                      readingBackground === "#FFFFFF" && styles.selectedBackground,
                    ]}
                    onPress={() => setReadingBackground("#FFFFFF")}
                    accessibilityRole="button"
                    accessibilityLabel={getLabel("White", "வெள்ளை", "සුදු")}
                    accessibilityState={{ selected: readingBackground === "#FFFFFF" }}
                  >
                    <Text style={styles.backgroundText}>
                      Aa
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.backgroundOption,
                      styles.creamBackground,
                      readingBackground === "#FFFBEA" && styles.selectedBackground,
                    ]}
                    onPress={() => setReadingBackground("#FFFBEA")}
                    accessibilityRole="button"
                    accessibilityLabel={getLabel("Cream", "கிரீம்", "ක්‍රීම්")}
                    accessibilityState={{ selected: readingBackground === "#FFFBEA" }}
                  >
                    <Text style={styles.backgroundText}>
                      Aa
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.backgroundOption,
                      styles.blueBackground,
                      readingBackground === "#EAF4FF" && styles.selectedBackground,
                    ]}
                    onPress={() => setReadingBackground("#EAF4FF")}
                    accessibilityRole="button"
                    accessibilityLabel={getLabel("Light blue", "இளம் நீலம்", "ලා නිල්")}
                    accessibilityState={{ selected: readingBackground === "#EAF4FF" }}
                  >
                    <Text style={styles.backgroundText}>
                      Aa
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.backgroundOption,
                      styles.greenBackground,
                      readingBackground === "#ECF8F1" && styles.selectedBackground,
                    ]}
                    onPress={() => setReadingBackground("#ECF8F1")}
                    accessibilityRole="button"
                    accessibilityLabel={getLabel("Light green", "இளம் பச்சை", "ලා කොළ")}
                    accessibilityState={{ selected: readingBackground === "#ECF8F1" }}
                  >
                    <Text style={styles.backgroundText}>
                      Aa
                    </Text>
                  </TouchableOpacity>
                </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.settingsDoneButton}
              onPress={() => setSettingsVisible(false)}
              accessibilityRole="button"
            >
              <Text style={styles.readButtonText}>
                {getLabel("Done", "முடிந்தது", "හරි")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Phonetic Assistance Modal */}
      <Modal
        visible={phoneticVisible}
        transparent
        animationType="fade"
        onRequestClose={closePhonetic}
      >
        <View style={styles.settingsOverlay}>
          <View style={styles.settingsPanel} accessibilityViewIsModal>
            <Text style={styles.settingsTitle}>
              Phonetic Assistance
            </Text>

            <ScrollView
              style={styles.settingsScroll}
              contentContainerStyle={styles.settingsScrollContent}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.controlTitle}>
                Enter an English word
              </Text>

              <TextInput
                style={[
                  styles.pasteInput,
                  {
                    minHeight: 48,
                    maxHeight: 60,
                    marginTop: 10,
                    marginBottom: 15,
                    fontSize: 18,
                  },
                ]}
                value={phoneticWord}
                onChangeText={(value) => {
                  setPhoneticWord(value);
                  setPhoneticResult(null);
                  setPhoneticError("");
                }}
                placeholder="Example: beautiful"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                editable={!phoneticLoading && !isPronouncing}
                maxLength={100}
                accessibilityLabel="English word"
              />

              <TouchableOpacity
                style={[
                  styles.readButton,
                  phoneticLoading && { opacity: 0.6 },
                ]}
                onPress={handleGeneratePhonetic}
                disabled={phoneticLoading || isPronouncing}
                accessibilityRole="button"
              >
                {phoneticLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.readButtonText}>
                    Generate Pronunciation
                  </Text>
                )}
              </TouchableOpacity>

              {phoneticError !== "" && (
                <Text
                  style={{
                    color: "#B42318",
                    backgroundColor: "#FEE2E2",
                    padding: 12,
                    borderRadius: 10,
                    marginBottom: 12,
                  }}
                  accessibilityRole="alert"
                >
                  {phoneticError}
                </Text>
              )}

              {phoneticResult && (
                <View style={styles.controlCard}>
                  <Text style={styles.controlTitle}>Word</Text>
                  <Text style={styles.title}>{phoneticResult.word}</Text>

                  <Text style={styles.controlTitle}>IPA Pronunciation</Text>
                  <Text style={styles.readingText}>{phoneticResult.phonetic}</Text>

                  <Text style={styles.controlTitle}>Syllables</Text>
                  <Text style={styles.readingText}>{phoneticResult.syllables}</Text>

                  <Text style={styles.controlTitle}>Easy Pronunciation</Text>
                  <Text style={styles.readingText}>{phoneticResult.pronunciation}</Text>

                  <TouchableOpacity
                    style={[
                      styles.readButton,
                      isPronouncing && { opacity: 0.6 },
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isPronouncing, busy: isPronouncing }}
                    disabled={isPronouncing}
                    onPress={() => {
                      if (!phoneticResult || pronunciationRef.current) return;

                      const playback = Symbol("pronunciation");
                      pronunciationRef.current = playback;
                      setIsPronouncing(true);
                      setPhoneticError("");

                      const finish = () => {
                        if (pronunciationRef.current !== playback) return;
                        pronunciationRef.current = null;
                        setIsPronouncing(false);
                      };

                      try {
                        Speech.speak(phoneticResult.word, {
                          language: "en-US",
                          rate: 0.7,
                          pitch: 1.0,
                          onDone: finish,
                          onStopped: finish,
                          onError: (error) => {
                            if (pronunciationRef.current !== playback) return;
                            console.error("Pronunciation error:", error);
                            setPhoneticError("Could not pronounce the word.");
                            finish();
                          },
                        });
                      } catch (error) {
                        if (pronunciationRef.current !== playback) return;
                        console.error("Pronunciation error:", error);
                        setPhoneticError("Could not pronounce the word.");
                        finish();
                      }
                    }}
                  >
                    <Text style={styles.readButtonText}>
                      {isPronouncing && !isPracticingSyllables
                        ? "🔊 Pronouncing..."
                        : "🔊 Pronounce Full Word"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.readButton,
                      { backgroundColor: "#EAF0FF" },
                      isPronouncing && { opacity: 0.6 },
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isPronouncing, busy: isPracticingSyllables }}
                    disabled={isPronouncing}
                    onPress={handlePracticeSyllables}
                  >
                    <Text style={[styles.readButtonText, { color: "#3157A4" }]}>
                      {isPracticingSyllables
                        ? "🔊 Practicing Syllables..."
                        : "🔊 Practice Syllables"}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>

            <TouchableOpacity
              style={styles.settingsDoneButton}
              onPress={closePhonetic}
              accessibilityRole="button"
            >
              <Text style={styles.readButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F9FC",
  },

  header: {
    paddingTop: 55,
    paddingHorizontal: 20,
    paddingBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F7F9FC",
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  backIcon: {
    fontSize: 32,
    color: "#3157A4",
    marginTop: -3,
  },

  headerTitleContainer: {
    flex: 1,
    marginLeft: 14,
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1F2937",
  },

  headerSubtitle: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },

  settingsButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#EAF0FF",
    alignItems: "center",
    justifyContent: "center",
  },

  settingsIcon: {
    fontSize: 19,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },

  introSection: {
    marginBottom: 20,
  },

  title: {
    fontSize: 27,
    fontWeight: "800",
    color: "#1F2937",
    marginBottom: 7,
  },

  description: {
    fontSize: 14,
    lineHeight: 21,
    color: "#6B7280",
  },

  readingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: "#E7EBF1",
    marginBottom: 28,
  },

  lessonHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 22,
  },

  lessonBadge: {
    backgroundColor: "#EAF0FF",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },

  lessonBadgeText: {
    color: "#3157A4",
    fontSize: 12,
    fontWeight: "700",
  },

  bookIcon: {
    fontSize: 25,
  },

  inputCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E7EBF1",
    marginBottom: 20,
  },
  inputTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#1F2937",
    marginBottom: 6,
  },
  inputHint: {
    fontSize: 13,
    lineHeight: 19,
    color: "#6B7280",
    marginBottom: 14,
  },
  uploadButton: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: "#3157A4",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  uploadButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  fileName: {
    fontSize: 12,
    color: "#3157A4",
    marginTop: 4,
  },
  uploadedBadge: {
    backgroundColor: "#ECFDF3",
    borderWidth: 1,
    borderColor: "#A6F4C5",
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
  },
  uploadedBadgeTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#067647",
  },
  uploadedBadgeMeta: {
    fontSize: 12,
    color: "#065F46",
    marginTop: 2,
  },
  orText: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
    marginVertical: 12,
  },
  pasteInput: {
    minHeight: 120,
    maxHeight: 260,
    borderWidth: 1,
    borderColor: "#D8DEE9",
    borderRadius: 12,
    padding: 12,
    color: "#1F2937",
    backgroundColor: "#FBFCFE",
  },
  clearTextButton: {
    alignSelf: "flex-start",
    marginTop: 10,
    paddingVertical: 7,
  },
  clearTextButtonText: {
    color: "#B42318",
    fontSize: 13,
    fontWeight: "700",
  },

  readingText: {
    color: "#1F2937",
    fontWeight: "500",
    marginBottom: 22,
  },

  readButton: {
    backgroundColor: "#3157A4",
    borderRadius: 14,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },

  stopButton: {
    backgroundColor: "#B84A4A",
  },

  readButtonIcon: {
    fontSize: 18,
    marginRight: 8,
  },

  readButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  speedSection: {
    marginBottom: 16,
  },

  speedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  speedTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#374151",
  },

  speedValue: {
    fontSize: 12,
    color: "#3157A4",
    fontWeight: "700",
  },

  speedButtons: {
    flexDirection: "row",
    gap: 8,
  },

  speedButton: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  selectedSpeedButton: {
    backgroundColor: "#EAF0FF",
    borderColor: "#3157A4",
  },

  speedButtonText: {
    color: "#4B5563",
    fontSize: 12,
    fontWeight: "700",
  },

  selectedSpeedText: {
    color: "#3157A4",
  },

  phoneticButton: {
    backgroundColor: "#F0F5FF",
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#DCE6FF",
  },

  phoneticIcon: {
    fontSize: 18,
    marginRight: 8,
  },

  phoneticText: {
    color: "#3157A4",
    fontSize: 14,
    fontWeight: "700",
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#1F2937",
    marginBottom: 13,
  },

  controlCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E7EBF1",
  },

  controlHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  controlTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 4,
  },

  controlValue: {
    fontSize: 13,
    color: "#6B7280",
  },

  controlButtons: {
    flexDirection: "row",
    gap: 8,
  },

  controlButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#EEF3FF",
    alignItems: "center",
    justifyContent: "center",
  },

  controlButtonText: {
    color: "#3157A4",
    fontSize: 25,
    fontWeight: "500",
  },

  backgroundCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E7EBF1",
  },

  backgroundOption: {
    width: 58,
    height: 58,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#D5D9E0",
  },

  whiteBackground: {
    backgroundColor: "#FFFFFF",
  },

  creamBackground: {
    backgroundColor: "#FFFBEA",
  },

  blueBackground: {
    backgroundColor: "#EAF4FF",
  },

  greenBackground: {
    backgroundColor: "#ECF8F1",
  },

  backgroundText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#374151",
  },

  tipCard: {
    backgroundColor: "#FFF8E7",
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "flex-start",
  },

  tipIcon: {
    fontSize: 22,
    marginRight: 12,
  },

  tipContent: {
    flex: 1,
  },

  tipTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#5B4A20",
    marginBottom: 5,
  },

  tipText: {
    fontSize: 13,
    lineHeight: 19,
    color: "#766431",
  },

  settingsOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },

  settingsPanel: {
    width: "100%",
    maxWidth: 560,
    height: "90%",
    flexShrink: 1,
    backgroundColor: "#F7F9FC",
    borderRadius: 22,
    padding: 16,
  },

  settingsTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1F2937",
    marginBottom: 10,
  },

  previewLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 6,
  },

  previewCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E7EBF1",
    padding: 12,
    marginBottom: 12,
  },

  previewText: {
    color: "#1F2937",
    fontWeight: "500",
  },

  settingsScroll: {
    flex: 1,
  },

  settingsScrollContent: {
    paddingBottom: 8,
  },

  selectedBackground: {
    borderColor: "#3157A4",
    borderWidth: 2,
  },

  settingsDoneButton: {
    marginTop: 10,
    backgroundColor: "#3157A4",
    borderRadius: 14,
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
  },

  bottomSpace: {
    height: 30,
  },
});
