import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ImageBackground,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
} from "../constants/colors";

const { width, height } = Dimensions.get("window");

const AuthScreen = ({ navigation }) => {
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
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
          >
            {/* Hero Section */}
            <View style={styles.heroSection}>
              <View style={styles.logoContainer}>
                <View style={styles.logoIcon}>
                  <Ionicons
                    name="location"
                    size={48}
                    color={colors.primary[500]}
                  />
                </View>
                <Text style={styles.appTitle}>NASAN SI TEACHER?</Text>
                <Text style={styles.appSubtitle}>
                  Find your teachers in real-time
                </Text>
                <Text style={styles.appDescription}>
                  Connect with teachers instantly and never miss a class again
                </Text>
              </View>
            </View>

            {/* Action Section */}
            <View style={styles.actionSection}>
              <View style={styles.actionCard}>
                <View style={styles.actionHeader}>
                  <Text style={styles.actionTitle}>Get Started</Text>
                  <Text style={styles.actionSubtitle}>
                    Choose your account type to continue
                  </Text>
                </View>

                <View style={styles.buttonContainer}>
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() => navigation.navigate("Login")}
                    activeOpacity={0.8}
                  >
                    <View style={styles.buttonIcon}>
                      <Ionicons
                        name="log-in"
                        size={24}
                        color={colors.text.inverse}
                      />
                    </View>
                    <View style={styles.buttonContent}>
                      <Text style={styles.buttonTitle}>Sign In</Text>
                      <Text style={styles.buttonSubtitle}>
                        Access your existing account
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={colors.text.inverse}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={() => navigation.navigate("Register")}
                    activeOpacity={0.8}
                  >
                    <View style={styles.buttonIconSecondary}>
                      <Ionicons
                        name="person-add"
                        size={24}
                        color={colors.primary[600]}
                      />
                    </View>
                    <View style={styles.buttonContent}>
                      <Text style={styles.buttonTitleSecondary}>
                        Create Account
                      </Text>
                      <Text style={styles.buttonSubtitleSecondary}>
                        Join our community today
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={colors.primary[600]}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ScrollView>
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
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
  },

  // Hero Section
  heroSection: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: spacing["4xl"],
    minHeight: height * 0.5,
  },
  logoContainer: {
    alignItems: "center",
    paddingHorizontal: spacing.lg,
  },
  logoIcon: {
    width: 100,
    height: 100,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.xl,
    ...shadows.lg,
  },
  appTitle: {
    fontSize: typography["4xl"],
    fontWeight: "bold",
    color: colors.text.inverse,
    marginBottom: spacing.md,
    textAlign: "center",
    letterSpacing: 0.5,
  },
  appSubtitle: {
    fontSize: typography.xl,
    color: colors.text.inverse,
    marginBottom: spacing.sm,
    textAlign: "center",
    fontWeight: "600",
    opacity: 0.9,
  },
  appDescription: {
    fontSize: typography.base,
    color: colors.text.inverse,
    textAlign: "center",
    lineHeight: typography.lineHeight.relaxed * typography.base,
    opacity: 0.8,
    maxWidth: width * 0.8,
  },

  // Action Section
  actionSection: {
    paddingBottom: spacing["2xl"],
  },
  actionCard: {
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius["2xl"],
    padding: spacing.xl,
    ...shadows.lg,
  },
  actionHeader: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  actionTitle: {
    fontSize: typography["2xl"],
    fontWeight: "bold",
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  actionSubtitle: {
    fontSize: typography.base,
    color: colors.text.secondary,
    textAlign: "center",
  },

  // Button Container
  buttonContainer: {
    gap: spacing.md,
  },

  // Primary Button
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primary[500],
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    ...shadows.md,
  },
  buttonIcon: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary[600],
    justifyContent: "center",
    alignItems: "center",
    marginRight: spacing.md,
  },
  buttonContent: {
    flex: 1,
  },
  buttonTitle: {
    fontSize: typography.lg,
    fontWeight: "600",
    color: colors.text.inverse,
    marginBottom: spacing.xs,
  },
  buttonSubtitle: {
    fontSize: typography.sm,
    color: colors.text.inverse,
    opacity: 0.9,
  },

  // Secondary Button
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background.secondary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: colors.primary[200],
    ...shadows.sm,
  },
  buttonIconSecondary: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary[50],
    justifyContent: "center",
    alignItems: "center",
    marginRight: spacing.md,
  },
  buttonTitleSecondary: {
    fontSize: typography.lg,
    fontWeight: "600",
    color: colors.primary[600],
    marginBottom: spacing.xs,
  },
  buttonSubtitleSecondary: {
    fontSize: typography.sm,
    color: colors.text.secondary,
  },
});

export default AuthScreen;
