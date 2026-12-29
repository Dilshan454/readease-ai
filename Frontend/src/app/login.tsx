
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { API_URL } from "@/constants/api";
import { useLanguage } from "@/context/LanguageContext";

const API_BASE_URL = API_URL.replace(/\/+$/, "");

export default function LoginScreen() {
  const router = useRouter();
  const { t, setLanguage, language } = useLanguage();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const getLabel = (
    english: string,
    tamil: string,
    sinhala: string
  ) => {
    if (language === "tamil") return tamil;
    if (language === "sinhala") return sinhala;
    return english;
  };

  const handleLogin = async () => {
    if (loading) return;

    setErrorMsg("");

    if (!email.trim() || !password) {
      setErrorMsg(
        getLabel(
          "Please enter email and password",
          "மின்னஞ்சல் மற்றும் கடவுச்சொல்லை உள்ளிடவும்",
          "විද්‍යුත් තැපෑල සහ මුරපදය ඇතුළත් කරන්න"
        )
      );
      return;
    }

    if (!email.includes("@") || !email.includes(".")) {
      setErrorMsg(
        getLabel(
          "Please enter a valid email address",
          "சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்",
          "වලංගු විද්‍යුත් තැපැල් ලිපිනයක් ඇතුළත් කරන්න"
        )
      );
      return;
    }

    if (password.length < 6) {
      setErrorMsg(
        getLabel(
          "Password must be at least 6 characters",
          "கடவுச்சொல்லில் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்",
          "මුරපදයට අවම වශයෙන් අක්ෂර 6ක් තිබිය යුතුය"
        )
      );
      return;
    }

    setLoading(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();

      const response = await fetch(
        `${API_BASE_URL}/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: normalizedEmail,
            password,
          }),
        }
      );

      const responseText = await response.text();

      let data: {
        message?: string;
        token?: string;
        user?: {
          name?: string;
          language?: string;
        };
      } = {};

      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        console.error("Backend returned non-JSON response");

        setErrorMsg(
          getLabel(
            "The server returned an unexpected response",
            "சேவையகத்திலிருந்து எதிர்பாராத பதில் கிடைத்துள்ளது",
            "සේවාදායකයෙන් අනපේක්ෂිත ප්‍රතිචාරයක් ලැබුණි"
          )
        );
        return;
      }

      if (response.ok && data.token) {
        // Save authentication token
        await AsyncStorage.setItem(
          "authToken",
          data.token
        );

        // Save user email
        await AsyncStorage.setItem(
          "userEmail",
          normalizedEmail
        );

        // Save user name
        if (data.user?.name) {
          await AsyncStorage.setItem(
            "userName",
            data.user.name
          );
        } else {
          await AsyncStorage.removeItem("userName");
        }

        // Keep the language selected before login
        setLanguage(language);

        // Convert frontend language to database format
        const selectedLanguage =
          language === "tamil"
            ? "Tamil"
            : language === "sinhala"
              ? "Sinhala"
              : "English";

        // Update the user's language in MongoDB
        try {
          const languageResponse = await fetch(
            `${API_BASE_URL}/language`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${data.token}`,
              },
              body: JSON.stringify({
                language: selectedLanguage,
              }),
            }
          );

          if (!languageResponse.ok) {
            console.error(
              "Failed to update language:",
              languageResponse.status
            );
          }
        } catch (error) {
          console.error(
            "Language update error:",
            error
          );
        }

        // Navigate to Home
        router.replace("/home");
      } else {
        setErrorMsg(
          data.message ||
            getLabel(
              "Invalid email or password",
              "தவறான மின்னஞ்சல் அல்லது கடவுச்சொல்",
              "වැරදි විද්‍යුත් තැපෑල හෝ මුරපදය"
            )
        );
      }
    } catch (error) {
      console.log("Login Error:", error);

      setErrorMsg(
        getLabel(
          "Cannot connect to backend server",
          "சேவையகத்துடன் இணைக்க முடியவில்லை",
          "සේවාදායකයට සම්බන්ධ විය නොහැක"
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Logo */}
        <Text style={styles.logo}>ReadEase</Text>

        {/* Title */}
        <Text style={styles.title}>
          {t.welcomeBack}
        </Text>

        <Text style={styles.subtitle}>
          {t.continueLearning}
        </Text>

        {/* Error box */}
        {errorMsg !== "" && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {errorMsg}
            </Text>
          </View>
        )}

        {/* Email input */}
        <Text style={styles.label}>
          {t.email}
        </Text>

        <TextInput
          style={styles.input}
          placeholder={t.enterEmail}
          placeholderTextColor="#9CA3AF"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!loading}
        />

        {/* Password input */}
        <Text style={styles.label}>
          {t.password}
        </Text>

        <View style={styles.passwordContainer}>
          <TextInput
            style={styles.passwordInput}
            placeholder={t.enterPassword}
            placeholderTextColor="#9CA3AF"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            editable={!loading}
          />

          <TouchableOpacity
            onPress={() =>
              setShowPassword(!showPassword)
            }
          >
            <Text style={styles.showText}>
              {showPassword ? t.hide : t.show}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Login button */}
        <TouchableOpacity
          style={[
            styles.loginButton,
            loading && { opacity: 0.6 },
          ]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.loginButtonText}>
              {t.login}
            </Text>
          )}
        </TouchableOpacity>

        {/* Go to Register */}
        <View style={styles.registerContainer}>
          <Text style={styles.registerText}>
            {t.dontHaveAccount}
          </Text>

          <TouchableOpacity
            onPress={() => router.push("/register")}
            style={styles.registerTouchable}
          >
            <Text style={styles.registerLink}>
              {t.register}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#F7F9FC",
    paddingHorizontal: 24,
    paddingTop: 70,
    paddingBottom: 30,
  },

  logo: {
    fontSize: 30,
    fontWeight: "800",
    color: "#3157A4",
    textAlign: "center",
    marginBottom: 35,
  },

  title: {
    fontSize: 30,
    fontWeight: "800",
    color: "#1F2937",
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 15,
    color: "#6B7280",
    marginBottom: 25,
  },

  errorBox: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },

  errorText: {
    color: "#B91C1C",
    fontSize: 14,
    fontWeight: "600",
  },

  label: {
    fontSize: 15,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 8,
    marginTop: 8,
  },

  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 15,
    fontSize: 16,
    color: "#1F2937",
    marginBottom: 10,
  },

  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingLeft: 16,
    paddingRight: 14,
    marginBottom: 10,
  },

  passwordInput: {
    flex: 1,
    paddingVertical: 15,
    fontSize: 16,
    color: "#1F2937",
  },

  showText: {
    color: "#3157A4",
    fontSize: 14,
    fontWeight: "700",
  },

  loginButton: {
    backgroundColor: "#3157A4",
    borderRadius: 14,
    alignItems: "center",
    paddingVertical: 16,
    marginTop: 12,
    marginBottom: 20,
  },

  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
  },

  registerContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },

  registerText: {
    color: "#6B7280",
    fontSize: 14,
    textAlign: "center",
  },

  registerTouchable: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },

  registerLink: {
    color: "#3157A4",
    fontSize: 14,
    fontWeight: "700",
  },
});
