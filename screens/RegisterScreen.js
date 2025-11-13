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

const RegisterScreen = ({ navigation, onAuthSuccess }) => {
  const [isTeacher, setIsTeacher] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    subject: "",
    grade: "",
  });

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    if (!formData.email || !formData.password || !formData.name) {
      Alert.alert("Error", "Please fill in all required fields");
      return false;
    }
    if (isTeacher && !formData.subject) {
      Alert.alert("Error", "Please enter your subject");
      return false;
    }
    if (!isTeacher && !formData.grade) {
      Alert.alert("Error", "Please enter your grade");
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return false;
    }
    if (formData.password.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters");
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
        response = await authService.registerTeacher({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          subject: formData.subject,
        });
      } else {
        response = await authService.registerStudent({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          grade: formData.grade,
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
                  <Text style={styles.headerTitle}>Create Account</Text>
                  <Text style={styles.headerSubtitle}>Join our community</Text>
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
                    <Text style={styles.inputLabel}>Full Name</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChangeText={(value) => handleInputChange("name", value)}
                      placeholderTextColor={colors.text.muted}
                    />
                  </View>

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

                  {isTeacher && (
                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>Subject</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="e.g., Mathematics, Science"
                        value={formData.subject}
                        onChangeText={(value) =>
                          handleInputChange("subject", value)
                        }
                        placeholderTextColor={colors.text.muted}
                      />
                    </View>
                  )}

                  {!isTeacher && (
                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>Grade/Class</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="e.g., Grade 10, Class A"
                        value={formData.grade}
                        onChangeText={(value) =>
                          handleInputChange("grade", value)
                        }
                        placeholderTextColor={colors.text.muted}
                      />
                    </View>
                  )}

                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>Password</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Create a password"
                      value={formData.password}
                      onChangeText={(value) =>
                        handleInputChange("password", value)
                      }
                      secureTextEntry
                      placeholderTextColor={colors.text.muted}
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>Confirm Password</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Confirm your password"
                      value={formData.confirmPassword}
                      onChangeText={(value) =>
                        handleInputChange("confirmPassword", value)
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
                    <Text style={styles.submitButtonText}>Create Account</Text>
                  )}
                </TouchableOpacity>

                {/* Login Link */}
                <TouchableOpacity
                  style={styles.loginLink}
                  onPress={() => navigation.navigate("Login")}
                >
                  <Text style={styles.loginLinkText}>
                    Already have an account?{" "}
                    <Text style={styles.loginLinkHighlight}>Sign in</Text>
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

  // Login Link
  loginLink: {
    alignItems: "center",
  },
  loginLinkText: {
    color: colors.text.secondary,
    fontSize: typography.sm,
  },
  loginLinkHighlight: {
    color: colors.primary[500],
    fontWeight: "600",
  },
});

export default RegisterScreen;
