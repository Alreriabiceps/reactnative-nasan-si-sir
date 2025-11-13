import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  ImageBackground,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { authService } from "../services/api";
import {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
} from "../constants/colors";

const LoginScreen = ({ navigation, onAuthSuccess }) => {
  const [isTeacher, setIsTeacher] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    if (!formData.email || !formData.password) {
      Alert.alert("Error", "Please fill in all required fields");
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      let response;
      if (isTeacher) {
        response = await authService.loginTeacher({
          email: formData.email,
          password: formData.password,
        });
      } else {
        response = await authService.loginStudent({
          email: formData.email,
          password: formData.password,
        });
      }

      Alert.alert("Success", response.message);
      if (isTeacher) {
        onAuthSuccess("teacher");
      } else {
        onAuthSuccess("student");
      }
    } catch (error) {
      Alert.alert("Error", error.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        source={require("../assets/logo/BACKGROUND.png")}
        style={styles.container}
        resizeMode="cover"
      >
        <LinearGradient
          colors={[colors.background.overlay, colors.secondary[900]]}
          style={styles.overlay}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.keyboardAvoidingView}
          >
            <ScrollView
              contentContainerStyle={styles.scrollContainer}
              showsVerticalScrollIndicator={false}
            >
              {/* Header */}
              <View style={styles.header}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => navigation.goBack()}
                >
                  <Ionicons
                    name="arrow-back"
                    size={24}
                    color={colors.text.inverse}
                  />
                </TouchableOpacity>
                <View style={styles.headerContent}>
                  <Text style={styles.headerTitle}>Welcome Back</Text>
                  <Text style={styles.headerSubtitle}>Sign in to continue</Text>
                </View>
              </View>

              {/* Form Card */}
              <View style={styles.formCard}>
                {/* User Type Toggle */}
                <View style={styles.userTypeContainer}>
                  <TouchableOpacity
                    style={[
                      styles.userTypeButton,
                      isTeacher && styles.userTypeButtonActive,
                    ]}
                    onPress={() => setIsTeacher(true)}
                  >
                    <Ionicons
                      name="school"
                      size={20}
                      color={
                        isTeacher ? colors.text.inverse : colors.text.secondary
                      }
                    />
                    <Text
                      style={[
                        styles.userTypeText,
                        isTeacher && styles.userTypeTextActive,
                      ]}
                    >
                      Teacher
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.userTypeButton,
                      !isTeacher && styles.userTypeButtonActive,
                    ]}
                    onPress={() => setIsTeacher(false)}
                  >
                    <Ionicons
                      name="person"
                      size={20}
                      color={
                        !isTeacher ? colors.text.inverse : colors.text.secondary
                      }
                    />
                    <Text
                      style={[
                        styles.userTypeText,
                        !isTeacher && styles.userTypeTextActive,
                      ]}
                    >
                      Student
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Form Fields */}
                <View style={styles.formFields}>
                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>Email Address</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter your email"
                      value={formData.email}
                      onChangeText={(value) =>
                        handleInputChange("email", value)
                      }
                      keyboardType="email-address"
                      autoCapitalize="none"
                      placeholderTextColor={colors.text.muted}
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>Password</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter your password"
                      value={formData.password}
                      onChangeText={(value) =>
                        handleInputChange("password", value)
                      }
                      secureTextEntry
                      placeholderTextColor={colors.text.muted}
                    />
                  </View>
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                  style={styles.submitButton}
                  onPress={handleSubmit}
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  {loading ? (
                    <ActivityIndicator
                      color={colors.text.inverse}
                      size="small"
                    />
                  ) : (
                    <Text style={styles.submitButtonText}>Sign In</Text>
                  )}
                </TouchableOpacity>

                {/* Register Link */}
                <TouchableOpacity
                  style={styles.registerLink}
                  onPress={() => navigation.navigate("Register")}
                >
                  <Text style={styles.registerLinkText}>
                    Don't have an account?{" "}
                    <Text style={styles.registerLinkHighlight}>Create one</Text>
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </LinearGradient>
      </ImageBackground>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.secondary[900],
  },
  container: {
    flex: 1,
  },
  overlay: {
    flex: 1,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.lg,
    marginBottom: spacing.lg,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.background.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: spacing.md,
    ...shadows.sm,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: typography["2xl"],
    fontWeight: "bold",
    color: colors.text.inverse,
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    fontSize: typography.base,
    color: colors.text.inverse,
    opacity: 0.8,
  },

  // Form Card
  formCard: {
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius["2xl"],
    padding: spacing.xl,
    ...shadows.lg,
  },

  // User Type Toggle
  userTypeContainer: {
    flexDirection: "row",
    backgroundColor: colors.background.secondary,
    borderRadius: borderRadius.lg,
    padding: spacing.xs,
    marginBottom: spacing.xl,
  },
  userTypeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
  },
  userTypeButtonActive: {
    backgroundColor: colors.primary[500],
    ...shadows.sm,
  },
  userTypeText: {
    marginLeft: spacing.sm,
    fontSize: typography.base,
    fontWeight: "600",
    color: colors.text.secondary,
  },
  userTypeTextActive: {
    color: colors.text.inverse,
  },

  // Form Fields
  formFields: {
    marginBottom: spacing.xl,
  },
  inputContainer: {
    marginBottom: spacing.lg,
  },
  inputLabel: {
    fontSize: typography.sm,
    fontWeight: "600",
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.background.secondary,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: typography.base,
    color: colors.text.primary,
    borderWidth: 1,
    borderColor: colors.border.light,
    ...shadows.sm,
  },

  // Submit Button
  submitButton: {
    backgroundColor: colors.primary[500],
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    alignItems: "center",
    marginBottom: spacing.lg,
    ...shadows.md,
  },
  submitButtonText: {
    color: colors.text.inverse,
    fontSize: typography.lg,
    fontWeight: "600",
  },

  // Register Link
  registerLink: {
    alignItems: "center",
  },
  registerLinkText: {
    color: colors.text.secondary,
    fontSize: typography.sm,
  },
  registerLinkHighlight: {
    color: colors.primary[500],
    fontWeight: "600",
  },
});

export default LoginScreen;
