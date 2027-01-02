import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useLanguage } from "@/context/LanguageContext";
import { API_URL, getAuthHeaders } from "@/constants/api";

export default function LessonsScreen() {
  const router = useRouter();
  const { language } = useLanguage();

  const getLabel = (
    english: string,
    tamil: string,
    sinhala: string
  ) => {
    if (language === "tamil") return tamil;
    if (language === "sinhala") return sinhala;
    return english;
  };

  const [lessons, setLessons] = useState<any[]>([]);
  const [progressRecords, setProgressRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchLessonsAndProgress();
  }, []);

  const fetchLessonsAndProgress = async () => {
    try {
      setLoading(true);
      setError("");

      const headers = await getAuthHeaders();

      const [lessonsResponse, progressResponse] = await Promise.all([
        fetch(`${API_URL}/lessons`, { headers }),
        fetch(`${API_URL}/progress`, { headers }),
      ]);

      if (!lessonsResponse.ok) {
        const errText = await lessonsResponse.text();
        throw new Error(
          `Lessons API (${lessonsResponse.status}): ${errText || "Failed"}`
        );
      }

      const lessonsData = await lessonsResponse.json();
      const lessonList = Array.isArray(lessonsData)
        ? lessonsData
        : lessonsData.lessons || lessonsData.data || [];
      setLessons(lessonList);

      if (progressResponse.ok) {
        const progressData = await progressResponse.json();
        setProgressRecords(
          Array.isArray(progressData)
            ? progressData
            : progressData.progress || progressData.data || []
        );
      } else {
        setProgressRecords([]);
      }
    } catch (err: any) {
      console.log("Lessons fetch error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const getLessonStatus = (lessonId: string) => {
    const record = progressRecords.find((p) => {
      const recordLessonId =
        typeof p.lesson === "string" ? p.lesson : p.lesson?._id;
      return recordLessonId === lessonId && p.completed === true;
    });

    return record ? "completed" : "current";
  };

  const getLessonProgress = (lessonId: string) => {
    return getLessonStatus(lessonId) === "completed" ? 100 : 0;
  };

  const completedLessons = lessons.filter(
    (lesson) => getLessonStatus(lesson._id) === "completed"
  ).length;

  const overallProgress =
    lessons.length > 0
      ? Math.round((completedLessons / lessons.length) * 100)
      : 0;

  const getStatusText = (status: string) => {
    if (status === "completed") {
      return getLabel("Completed", "முடிந்தது", "සම්පූර්ණයි");
    }

    return getLabel("Start Lesson", "தொடங்குங்கள்", "ආරම්භ කරන්න");
  };

  const handleLessonPress = (id: string) => {
    router.push(`/lessons/${id}`);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>
            {getLabel("Lessons", "பாடங்கள்", "පාඩම්")}
          </Text>
          <Text style={styles.headerSubtitle}>
            {getLabel(
              "Learn at your own pace",
              "உங்கள் வேகத்தில் கற்றுக்கொள்ளுங்கள்",
              "ඔබේම වේගයෙන් ඉගෙන ගන්න"
            )}
          </Text>
        </View>

        <View style={styles.headerIconContainer}>
          <Text style={styles.headerIcon}>📚</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {loading && (
          <View style={{ padding: 30, alignItems: "center" }}>
            <ActivityIndicator size="large" color="#3157A4" />
            <Text style={{ marginTop: 10, color: "#6B7280" }}>
              Loading lessons...
            </Text>
          </View>
        )}

        {error !== "" && !loading && (
          <View style={{ padding: 20 }}>
            <Text style={{ color: "#D32F2F", marginBottom: 10 }}>
              {error}
            </Text>

            <TouchableOpacity onPress={fetchLessonsAndProgress}>
              <Text style={{ color: "#3157A4", fontWeight: "bold" }}>
                Retry
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Intro */}
        <View style={styles.introSection}>
          <Text style={styles.title}>
            {getLabel(
              "Your Learning Lessons",
              "உங்கள் கற்றல் பாடங்கள்",
              "ඔබේ ඉගෙනුම් පාඩම්"
            )}
          </Text>
          <Text style={styles.description}>
            {getLabel(
              "Choose a lesson and learn step by step.",
              "ஒரு பாடத்தைத் தேர்ந்தெடுத்து படிப்படியாக கற்றுக்கொள்ளுங்கள்.",
              "පාඩමක් තෝරාගෙන පියවරෙන් පියවර ඉගෙන ගන්න."
            )}
          </Text>
        </View>

        {/* Overall Progress */}
        <View style={styles.progressCard}>
          <View style={styles.progressTop}>
            <View>
              <Text style={styles.progressLabel}>
                {getLabel(
                  "Overall Progress",
                  "மொத்த முன்னேற்றம்",
                  "සමස්ත ප්‍රගතිය"
                )}
              </Text>
              <Text style={styles.progressPercentage}>{overallProgress}%</Text>
            </View>
            <View style={styles.progressIconContainer}>
              <Text style={styles.progressIcon}>🎯</Text>
            </View>
          </View>
          <View style={styles.progressBarBackground}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${overallProgress}%` },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {getLabel(
              "Keep going! You are making progress.",
              "தொடர்ந்து முயற்சி செய்யுங்கள்! நீங்கள் முன்னேறிக் கொண்டிருக்கிறீர்கள்.",
              "දිගටම කරගෙන යන්න! ඔබ ප්‍රගතියක් ලබා ගනිමින් සිටී."
            )}
          </Text>
        </View>

        {/* Section Title */}
        <Text style={styles.sectionTitle}>
          {getLabel(
            "Available Lessons",
            "கிடைக்கும் பாடங்கள்",
            "ලබා ගත හැකි පාඩම්"
          )}
        </Text>

        {/* Empty State */}
        {!loading && error === "" && lessons.length === 0 && (
          <View style={styles.lessonCard}>
            <Text style={styles.lessonTitle}>
              {getLabel(
                "No lessons available yet",
                "இன்னும் பாடங்கள் இல்லை",
                "තවම පාඩම් නොමැත"
              )}
            </Text>
            <Text style={styles.lessonDescription}>
              {getLabel(
                "Add lesson records in the backend database to display them here.",
                "பாடங்களைக் காட்ட தரவுத்தளத்தில் சேர்க்கவும்.",
                "පාඩම් පෙන්වීමට backend database එකේ lessons ඇතුළත් කරන්න."
              )}
            </Text>
          </View>
        )}

        {/* Lesson Cards */}
        {!loading &&
          lessons.map((lesson, index) => {
            const status = getLessonStatus(lesson._id);
            const progress = getLessonProgress(lesson._id);

            const icons = ["📖", "💬", "📚", "🧠"];

            return (
              <View key={lesson._id} style={styles.lessonCard}>
                <View style={styles.lessonTop}>
                  <View
                    style={[
                      styles.lessonIconContainer,
                      status === "completed" &&
                        styles.completedIconContainer,
                      status === "current" &&
                        styles.currentIconContainer,
                    ]}
                  >
                    <Text style={styles.lessonIcon}>
                      {status === "completed"
                        ? "✅"
                        : icons[index % icons.length]}
                    </Text>
                  </View>

                  <View style={styles.lessonNumberContainer}>
                    <Text style={styles.lessonNumber}>
                      {getLabel(
                        `Lesson ${index + 1}`,
                        `பாடம் ${index + 1}`,
                        `පාඩම ${index + 1}`
                      )}
                    </Text>

                    <View
                      style={[
                        styles.statusBadge,
                        status === "completed"
                          ? styles.completedBadge
                          : styles.currentBadge,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          status === "completed"
                            ? styles.completedStatusText
                            : styles.currentStatusText,
                        ]}
                      >
                        {getStatusText(status)}
                      </Text>
                    </View>
                  </View>
                </View>

                <Text style={styles.lessonTitle}>{lesson.title}</Text>

                <Text style={styles.lessonDescription}>
                  {lesson.description}
                </Text>

                <View style={styles.lessonProgressSection}>
                  <View style={styles.lessonProgressHeader}>
                    <Text style={styles.lessonProgressLabel}>
                      {getLabel("Progress", "முன்னேற்றம்", "ප්‍රගතිය")}
                    </Text>

                    <Text style={styles.lessonProgressValue}>
                      {progress}%
                    </Text>
                  </View>

                  <View style={styles.lessonProgressBackground}>
                    <View
                      style={[
                        styles.lessonProgressFill,
                        { width: `${progress}%` },
                      ]}
                    />
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.lessonButton}
                  activeOpacity={0.8}
                  onPress={() => handleLessonPress(lesson._id)}
                >
                  <Text style={styles.lessonButtonText}>
                    {getLabel(
                      "Start Lesson",
                      "பாடத்தைத் தொடங்குங்கள்",
                      "පාඩම ආරම්භ කරන්න"
                    )}
                  </Text>

                  <Text style={styles.lessonButtonArrow}>→</Text>
                </TouchableOpacity>
              </View>
            );
          })}

        <View style={styles.bottomSpace} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9FC" },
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
  backIcon: { fontSize: 32, color: "#3157A4", marginTop: -3 },
  headerTitleContainer: { flex: 1, marginLeft: 14 },
  headerTitle: { fontSize: 20, fontWeight: "800", color: "#1F2937" },
  headerSubtitle: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  headerIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#EAF0FF",
    alignItems: "center",
    justifyContent: "center",
  },
  headerIcon: { fontSize: 20 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 20 },
  introSection: { marginBottom: 20 },
  title: {
    fontSize: 27,
    fontWeight: "800",
    color: "#1F2937",
    marginBottom: 7,
  },
  description: { fontSize: 14, lineHeight: 21, color: "#6B7280" },
  progressCard: {
    backgroundColor: "#3157A4",
    borderRadius: 20,
    padding: 20,
    marginBottom: 28,
  },
  progressTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  progressLabel: {
    fontSize: 13,
    color: "#DCE6FF",
    fontWeight: "600",
    marginBottom: 4,
  },
  progressPercentage: { fontSize: 28, color: "#FFFFFF", fontWeight: "800" },
  progressIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  progressIcon: { fontSize: 23 },
  progressBarBackground: {
    height: 8,
    borderRadius: 10,
    backgroundColor: "#5C7BC0",
    overflow: "hidden",
    marginBottom: 10,
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
  },
  progressText: { fontSize: 12, color: "#EAF0FF", lineHeight: 18 },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#1F2937",
    marginBottom: 13,
  },
  lessonCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E7EBF1",
  },
  lockedLessonCard: { opacity: 0.65 },
  lessonTop: { flexDirection: "row", alignItems: "center", marginBottom: 15 },
  lessonIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: "#F3F6FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  completedIconContainer: { backgroundColor: "#ECF8F1" },
  currentIconContainer: { backgroundColor: "#EAF0FF" },
  lockedIconContainer: { backgroundColor: "#F3F4F6" },
  lessonIcon: { fontSize: 22 },
  lessonNumberContainer: { flex: 1 },
  lessonNumber: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "700",
    marginBottom: 5,
  },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  completedBadge: { backgroundColor: "#E8F7EE" },
  currentBadge: { backgroundColor: "#EAF0FF" },
  lockedBadge: { backgroundColor: "#F1F2F4" },
  statusText: { fontSize: 10, fontWeight: "800" },
  completedStatusText: { color: "#2D7A4B" },
  currentStatusText: { color: "#3157A4" },
  lockedStatusText: { color: "#6B7280" },
  lessonTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1F2937",
    marginBottom: 7,
  },
  lessonDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: "#6B7280",
    marginBottom: 15,
  },
  lessonProgressSection: { marginBottom: 15 },
  lessonProgressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 7,
  },
  lessonProgressLabel: { fontSize: 11, color: "#6B7280", fontWeight: "600" },
  lessonProgressValue: { fontSize: 11, color: "#3157A4", fontWeight: "800" },
  lessonProgressBackground: {
    height: 6,
    backgroundColor: "#EEF1F5",
    borderRadius: 10,
    overflow: "hidden",
  },
  lessonProgressFill: {
    height: "100%",
    backgroundColor: "#3157A4",
    borderRadius: 10,
  },
  lessonButton: {
    backgroundColor: "#3157A4",
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  lockedLessonButton: { backgroundColor: "#F1F2F4" },
  lessonButtonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  lockedLessonButtonText: { color: "#6B7280" },
  lessonButtonArrow: { color: "#FFFFFF", fontSize: 18, marginLeft: 8 },
  bottomSpace: { height: 30 },
});