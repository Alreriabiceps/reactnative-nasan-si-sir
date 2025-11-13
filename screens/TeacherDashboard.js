import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Switch,
  TextInput,
  ScrollView,
  ActivityIndicator,
  ImageBackground,
  Linking,
  Vibration,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { teacherService, authService } from "../services/api";
import socketService from "../services/socketService";
import locationService from "../services/locationService";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import {
  registerForPushNotificationsAsync,
  configureAndroidNotifications,
} from "../utils/notifications";
import {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
} from "../constants/colors";

const TeacherDashboard = ({ navigation, onLogout }) => {
  const [teacher, setTeacher] = useState(null);
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState("Available");
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [statusSaving, setStatusSaving] = useState(false);
  const [locationDescription, setLocationDescription] = useState("");
  const [locationDescriptionSaving, setLocationDescriptionSaving] =
    useState(false);
  const vibrationTimeoutRef = useRef(null);
  const notificationReceivedListener = useRef(null);
  const notificationResponseListener = useRef(null);
  const lastAlertRef = useRef({});
  const cancelVibration = () => {
    if (vibrationTimeoutRef.current) {
      clearTimeout(vibrationTimeoutRef.current);
      vibrationTimeoutRef.current = null;
    }
    Vibration.cancel();
  };

  const shouldProcessEvent = (key) => {
    const now = Date.now();
    const last = lastAlertRef.current[key] ?? 0;
    if (now - last < 2000) {
      return false;
    }
    lastAlertRef.current[key] = now;
    return true;
  };

  const performStrongVibration = () => {
    cancelVibration();
    const pattern = [
      0,
      600,
      150,
      600,
      150,
      600,
      150,
      600,
      150,
      600,
      150,
      600,
      150,
      600,
      150,
      600,
      150,
      600,
      150,
      600,
    ];
    Vibration.vibrate(pattern, false);
    vibrationTimeoutRef.current = setTimeout(() => {
      Vibration.cancel();
      vibrationTimeoutRef.current = null;
    }, 5000);
  };

  const triggerStandardPing = (studentName = "A student") => {
    if (!shouldProcessEvent("studentPing")) {
      return;
    }
    performStrongVibration();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      "Student Ping",
      `${studentName} wants to meet you.`,
      [{ text: "OK" }],
      { cancelable: true }
    );
  };

  const playAudioAlert = async (studentName = "A student") => {
    if (!shouldProcessEvent("studentAudioPing")) {
      return;
    }
    try {
      const { Audio } = await import("expo-av");
      if (!socketService.audioSound) {
        socketService.audioSound = new Audio.Sound();
        await socketService.audioSound.loadAsync(require("../audio/sir.mp3"));
      }
      await socketService.audioSound.replayAsync();
    } catch (error) {
      console.error("Error playing audio ping:", error);
    }
    Alert.alert(
      "Sound Alert",
      `${studentName} sent a sound alert.`,
      [{ text: "OK" }],
      { cancelable: true }
    );
  };


  useEffect(() => {
    loadTeacherProfile();
    initializeSocket();

    return () => {
      socketService.disconnect();
      locationService.stopLocationTracking();
    };
  }, []);

  useEffect(() => {
    if (!teacher?._id) {
      return;
    }

    configureAndroidNotifications();

    let cancelled = false;
    (async () => {
      const token = await registerForPushNotificationsAsync();
      if (!token || cancelled) {
        return;
      }
      try {
        await teacherService.registerPushToken(token);
      } catch (error) {
        console.error("Failed to register push token:", error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [teacher?._id]);

  const loadTeacherProfile = async () => {
    try {
      const response = await teacherService.getProfile();
      setTeacher(response.teacher);
      setIsActive(response.teacher.active);
      setStatus(response.teacher.status);
      setLocationDescription(response.teacher.locationDescription || "");
      if (response.teacher?._id) {
        socketService.joinRoom(`teacher-${response.teacher._id}`);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to load profile");
    }
  };

  const initializeSocket = async () => {
    try {
      const storedUser = await authService.getStoredUser();
      if (storedUser?.token) {
        const userId =
          storedUser.userData?._id || storedUser.userData?.id || null;
        socketService.connect(storedUser.token);
        socketService.joinRoom("teachers");
        if (userId) {
          socketService.joinRoom(`teacher-${userId}`);
        }
      }
    } catch (error) {
      console.error("Socket initialization error:", error);
    }
  };

  const handleToggleActive = async () => {
    setLoading(true);
    try {
      const response = await teacherService.toggleActiveStatus(
        !isActive,
        status
      );
      setIsActive(!isActive);
      setTeacher(response.teacher);
      setStatus(response.teacher.status);
      setLocationDescription(response.teacher.locationDescription || "");
      socketService.joinRoom(`teacher-${response.teacher._id}`);

      // Backend will handle the status update emission

      if (!isActive) {
        startLocationSharing();
      } else {
        stopLocationSharing();
      }

      Alert.alert("Success", response.message);
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to update status");
    } finally {
      setLoading(false);
    }
  };

  const startLocationSharing = async () => {
    try {
      setLocationLoading(true);

      // Check location status first
      const locationStatus = await locationService.checkLocationStatus();
      console.log("Location status:", locationStatus);

      if (!locationStatus.servicesEnabled) {
        Alert.alert(
          "Location Services Disabled",
          "Please enable location services in your device settings to share your location.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Open Settings", onPress: () => Linking.openSettings() },
          ]
        );
        setLocationLoading(false);
        return;
      }

      let permissionGranted = locationStatus.permissionGranted;

      if (!permissionGranted) {
        const permissionResult = await locationService.requestPermissions();

        if (!permissionResult.servicesEnabled) {
          Alert.alert(
            "Location Services Disabled",
            "Please enable location services in your device settings to share your location.",
            [
              { text: "Cancel", style: "cancel" },
              { text: "Open Settings", onPress: () => Linking.openSettings() },
            ]
          );
          setLocationLoading(false);
          return;
        }

        if (!permissionResult.granted) {
          const message =
            permissionResult.status === "denied"
              ? "Location permission was denied. You can enable it in your device settings."
              : "Location permission is required to share your location with students.";

          const actions = [
            { text: "Cancel", style: "cancel" },
            permissionResult.canAskAgain
              ? {
                  text: "Try Again",
                  onPress: () => startLocationSharing(),
                }
              : {
                  text: "Open Settings",
                  onPress: () => Linking.openSettings(),
                },
          ];

          Alert.alert("Location Permission Required", message, actions);
          setLocationLoading(false);
          return;
        }

        permissionGranted = true;
      }

      const location = await locationService.getCurrentLocation();
      setCurrentLocation(location);

      await teacherService.updateLocation(
        location.latitude,
        location.longitude
      );

      locationService.startLocationTracking((newLocation) => {
        setCurrentLocation(newLocation);

        socketService.updateLocation({
          teacherId: teacher._id,
          name: teacher.name,
          subject: teacher.subject,
          location: {
            latitude: newLocation.latitude,
            longitude: newLocation.longitude,
          },
          status: teacher?.status ?? status,
          locationDescription:
            teacher?.locationDescription ?? locationDescription,
        });

        teacherService.updateLocation(
          newLocation.latitude,
          newLocation.longitude
        );
      });
    } catch (error) {
      console.error("Location sharing error:", error);
      Alert.alert(
        "Location Error",
        error.message ||
          "Failed to get your location. Please check your location settings and try again.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Retry", onPress: () => startLocationSharing() },
        ]
      );
    } finally {
      setLocationLoading(false);
    }
  };

  const stopLocationSharing = () => {
    locationService.stopLocationTracking();
    setCurrentLocation(null);
  };

  useEffect(() => {
    let mounted = true;
    const handleStudentPing = (data) => {
      if (!mounted) return;
      const studentName = data?.studentName || "A student";
      console.log("Received student ping:", data);
      triggerStandardPing(studentName);
    };

    const handleStudentAudioPing = (data) => {
      if (!mounted) return;
      const studentName = data?.studentName || "A student";
      console.log("Received student audio ping:", data);
      playAudioAlert(studentName);
    };

    socketService.onStudentPing(handleStudentPing);
    socketService.onStudentAudioPing(handleStudentAudioPing);

    notificationReceivedListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        const { type, studentName } =
          notification.request.content.data || {};
        if (type === "studentAudioPing") {
          playAudioAlert(studentName || "A student");
        } else if (type === "studentPing") {
          triggerStandardPing(studentName || "A student");
        }
      });

    notificationResponseListener.current =
      Notifications.addNotificationResponseReceivedListener(() => {
        // No-op for now; could navigate or log analytics.
      });

    return () => {
      mounted = false;
      socketService.offStudentPing();
      socketService.offStudentAudioPing();
      if (socketService.audioSound) {
        socketService.audioSound.unloadAsync();
        socketService.audioSound = null;
      }
      if (notificationReceivedListener.current) {
        Notifications.removeNotificationSubscription(
          notificationReceivedListener.current
        );
      }
      if (notificationResponseListener.current) {
        Notifications.removeNotificationSubscription(
          notificationResponseListener.current
        );
      }
      cancelVibration();
    };
  }, []);
  const handleStatusUpdate = async () => {
    const trimmedStatus = status.trim();

    if (!trimmedStatus) {
      Alert.alert("Status Required", "Please enter a status message before sending.");
      return;
    }

    setStatusSaving(true);
    try {
      const response = await teacherService.updateStatusMessage(trimmedStatus);
      setTeacher((prev) =>
        prev
          ? {
              ...prev,
              status: response.teacher.status,
              locationDescription: response.teacher.locationDescription,
            }
          : response.teacher
      );
      setStatus(response.teacher.status);
      setLocationDescription(response.teacher.locationDescription || "");
      Alert.alert("Success", "Status updated successfully.");
    } catch (error) {
      Alert.alert(
        "Error",
        error.message || "Failed to update status. Please try again."
      );
    } finally {
      setStatusSaving(false);
    }
  };

  const handleLocationDescriptionUpdate = async () => {
    const trimmedDescription = locationDescription.trim();

    if (!trimmedDescription) {
      Alert.alert(
        "Location Required",
        "Please enter where you are (e.g., Computer Lab, Room 205)."
      );
      return;
    }

    setLocationDescriptionSaving(true);
    try {
      const response = await teacherService.updateLocationDescription(
        trimmedDescription
      );
      setTeacher((prev) =>
        prev
          ? {
              ...prev,
              locationDescription: response.teacher.locationDescription,
            }
          : response.teacher
      );
      setLocationDescription(response.teacher.locationDescription || "");
      Alert.alert("Success", "Location details updated.");
    } catch (error) {
      Alert.alert(
        "Error",
        error.message ||
          "Failed to update your location details. Please try again."
      );
    } finally {
      setLocationDescriptionSaving(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await authService.logout();
          onLogout();
        },
      },
    ]);
  };

  if (!teacher) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary[500]} />
          <Text style={styles.loadingText}>Loading your profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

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
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.profileSection}>
                <View style={styles.avatar}>
                  <Ionicons
                    name="school"
                    size={32}
                    color={colors.primary[500]}
                  />
                </View>
                <View style={styles.profileInfo}>
                  <Text style={styles.teacherName}>{teacher.name}</Text>
                  <Text style={styles.teacherSubject}>{teacher.subject}</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.logoutButton}
                onPress={handleLogout}
              >
                <Ionicons
                  name="log-out"
                  size={24}
                  color={colors.text.primary}
                />
              </TouchableOpacity>
            </View>

            {/* Status Card */}
            <View style={styles.statusCard}>
              <View style={styles.statusHeader}>
                <Text style={styles.statusTitle}>Status</Text>
                <View style={styles.statusIndicator}>
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor: isActive
                          ? colors.accent.success
                          : colors.neutral[400],
                      },
                    ]}
                  />
                  <Text style={styles.statusText}>
                    {isActive ? "Online" : "Offline"}
                  </Text>
                </View>
              </View>

              <View style={styles.toggleContainer}>
                <Text style={styles.toggleLabel}>Share Location</Text>
                <Switch
                  value={isActive}
                  onValueChange={handleToggleActive}
                  disabled={loading}
                  trackColor={{
                    false: colors.neutral[300],
                    true: colors.primary[200],
                  }}
                  thumbColor={
                    isActive ? colors.primary[500] : colors.neutral[500]
                  }
                />
              </View>

              {locationLoading && (
                <View style={styles.locationLoading}>
                  <ActivityIndicator size="small" color={colors.primary[500]} />
                  <Text style={styles.locationLoadingText}>
                    Getting your location...
                  </Text>
                </View>
              )}

              {currentLocation && (
                <View style={styles.locationInfo}>
                  <Text style={styles.locationTitle}>Current Location</Text>
                  <Text style={styles.locationText}>
                    Lat: {currentLocation.latitude.toFixed(6)}
                  </Text>
                  <Text style={styles.locationText}>
                    Lng: {currentLocation.longitude.toFixed(6)}
                  </Text>
                </View>
              )}
            </View>

            {/* Exact Location Card */}
            <View style={styles.locationDescriptionCard}>
              <Text style={styles.messageTitle}>Exact Spot</Text>
              <View style={styles.messageInputWrapper}>
                <TextInput
                  style={styles.messageInput}
                  placeholder="e.g., Computer Lab, Room 205"
                  value={locationDescription}
                  onChangeText={setLocationDescription}
                  placeholderTextColor={colors.text.muted}
                  multiline
                />
                <TouchableOpacity
                  style={[
                    styles.sendButton,
                    locationDescriptionSaving && styles.sendButtonDisabled,
                  ]}
                  onPress={handleLocationDescriptionUpdate}
                  disabled={locationDescriptionSaving}
                >
                  {locationDescriptionSaving ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Ionicons name="location" size={18} color="#fff" />
                  )}
                </TouchableOpacity>
              </View>
              <View style={styles.locationDescriptionHintRow}>
                <Ionicons
                  name="navigate"
                  size={16}
                  color={colors.primary[500]}
                />
                <Text style={styles.locationDescriptionHint}>
                  Share the room or area so students can find you faster.
                </Text>
              </View>
            </View>

            {/* Status Message Card */}
            <View style={styles.messageCard}>
              <Text style={styles.messageTitle}>Status Message</Text>
              <View style={styles.messageInputWrapper}>
                <TextInput
                  style={styles.messageInput}
                  placeholder="Add a status message..."
                  value={status}
                  onChangeText={setStatus}
                  placeholderTextColor={colors.text.muted}
                  multiline
                />
                <TouchableOpacity
                  style={[
                    styles.sendButton,
                    statusSaving && styles.sendButtonDisabled,
                  ]}
                  onPress={handleStatusUpdate}
                  disabled={statusSaving}
                >
                  {statusSaving ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Ionicons name="send" size={18} color="#fff" />
                  )}
                </TouchableOpacity>
              </View>
              <Text style={styles.messageHint}>
                Let students know where you are or what you're doing
              </Text>
            </View>

            {/* Instructions Card */}
            <View style={styles.instructionsCard}>
              <View style={styles.instructionItem}>
                <View style={styles.instructionIcon}>
                  <Ionicons
                    name="location"
                    size={20}
                    color={colors.primary[500]}
                  />
                </View>
                <Text style={styles.instructionText}>
                  Enable location sharing to let students find you
                </Text>
              </View>
              <View style={styles.instructionItem}>
                <View style={styles.instructionIcon}>
                  <Ionicons
                    name="chatbubble"
                    size={20}
                    color={colors.primary[500]}
                  />
                </View>
                <Text style={styles.instructionText}>
                  Add a status message to let students know where you are
                </Text>
              </View>
              <View style={styles.instructionItem}>
                <View style={styles.instructionIcon}>
                  <Ionicons
                    name="navigate"
                    size={20}
                    color={colors.primary[500]}
                  />
                </View>
                <Text style={styles.instructionText}>
                  Include the exact spot (e.g., Computer Lab) for quick meetups
                </Text>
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
    paddingBottom: spacing.xl,
  },

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background.primary,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: typography.base,
    color: colors.text.secondary,
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.lg,
    marginBottom: spacing.lg,
  },
  profileSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: spacing.md,
    ...shadows.md,
  },
  profileInfo: {
    flex: 1,
  },
  teacherName: {
    fontSize: typography.xl,
    fontWeight: "bold",
    color: colors.text.inverse,
    marginBottom: spacing.xs,
  },
  teacherSubject: {
    fontSize: typography.base,
    color: colors.text.inverse,
    opacity: 0.8,
  },
  logoutButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.background.primary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border.light,
    ...shadows.sm,
  },

  // Status Card
  statusCard: {
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius["2xl"],
    padding: spacing.xl,
    marginBottom: spacing.lg,
    ...shadows.lg,
  },
  statusHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  statusTitle: {
    fontSize: typography.lg,
    fontWeight: "bold",
    color: colors.text.primary,
  },
  statusIndicator: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.full,
    marginRight: spacing.sm,
  },
  statusText: {
    fontSize: typography.sm,
    color: colors.text.secondary,
    fontWeight: "600",
  },
  toggleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  toggleLabel: {
    fontSize: typography.base,
    color: colors.text.primary,
    fontWeight: "600",
  },
  locationLoading: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  locationLoadingText: {
    marginLeft: spacing.sm,
    fontSize: typography.sm,
    color: colors.text.secondary,
  },
  locationInfo: {
    backgroundColor: colors.background.secondary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  locationTitle: {
    fontSize: typography.sm,
    fontWeight: "600",
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  locationText: {
    fontSize: typography.sm,
    color: colors.text.secondary,
    fontFamily: "monospace",
  },

  // Location Description Card
  locationDescriptionCard: {
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius["2xl"],
    padding: spacing.xl,
    marginBottom: spacing.lg,
    ...shadows.lg,
  },
  locationDescriptionHintRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.md,
  },
  locationDescriptionHint: {
    marginLeft: spacing.sm,
    fontSize: typography.sm,
    color: colors.text.secondary,
  },

  // Message Card
  messageCard: {
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius["2xl"],
    padding: spacing.xl,
    marginBottom: spacing.lg,
    ...shadows.lg,
  },
  messageTitle: {
    fontSize: typography.lg,
    fontWeight: "bold",
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  messageInput: {
    backgroundColor: colors.background.secondary,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: typography.base,
    color: colors.text.primary,
    borderWidth: 1,
    borderColor: colors.border.light,
    minHeight: 80,
    textAlignVertical: "top",
    ...shadows.sm,
    paddingRight: spacing["2xl"],
  },
  messageInputWrapper: {
    position: "relative",
  },
  sendButton: {
    position: "absolute",
    right: spacing.sm,
    bottom: spacing.sm,
    backgroundColor: colors.primary[500],
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    justifyContent: "center",
    alignItems: "center",
    ...shadows.sm,
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  messageHint: {
    fontSize: typography.sm,
    color: colors.text.muted,
    marginTop: spacing.sm,
  },

  // Instructions Card
  instructionsCard: {
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius["2xl"],
    padding: spacing.xl,
    ...shadows.lg,
  },
  instructionItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  instructionIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary[50],
    justifyContent: "center",
    alignItems: "center",
    marginRight: spacing.md,
  },
  instructionText: {
    flex: 1,
    fontSize: typography.base,
    color: colors.text.secondary,
    lineHeight: typography.lineHeight.relaxed * typography.base,
  },
});

export default TeacherDashboard;
