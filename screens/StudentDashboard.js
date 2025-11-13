import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  ImageBackground,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Location from "expo-location";
import { studentService, teacherService, authService } from "../services/api";
import socketService from "../services/socketService";
import {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
} from "../constants/colors";

const StudentDashboard = ({ navigation, onLogout }) => {
  const [student, setStudent] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [userLocation, setUserLocation] = useState(null);

  // Calculate distance between two coordinates in meters
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  };

  useEffect(() => {
    loadStudentProfile();
    loadTeachers();
    initializeSocket();
    getUserLocation();

    return () => {
      socketService.disconnect();
      socketService.removeTeacherLocationListener();
      socketService.removeTeacherStatusListener();
    };
  }, []);

  const loadStudentProfile = async () => {
    try {
      const response = await studentService.getProfile();
      setStudent(response.student);
    } catch (error) {
      Alert.alert("Error", "Failed to load profile");
    }
  };

  const loadTeachers = async () => {
    setLoading(true);
    try {
      const response = await teacherService.getActiveTeachers();
      setTeachers(
        response.teachers.map((teacher) => ({
          ...teacher,
          locationDescription: teacher.locationDescription || "",
        }))
      );
    } catch (error) {
      Alert.alert("Error", "Failed to load teachers");
    } finally {
      setLoading(false);
    }
  };

  const initializeSocket = async () => {
    try {
      const { token } = await authService.getStoredUser();
      if (token) {
        socketService.connect(token);
        socketService.joinRoom("students");

        // Listen for teacher location updates
        socketService.onTeacherLocationUpdate((data) => {
          setTeachers((prevTeachers) =>
            prevTeachers.map((teacher) =>
              teacher._id === data.teacherId
                ? {
                    ...teacher,
                    location: data.location,
                    locationDescription:
                      data.locationDescription ?? teacher.locationDescription,
                  }
                : teacher
            )
          );
        });

        // Listen for teacher status updates (when teacher goes online/offline)
        socketService.onTeacherStatusUpdate((data) => {
          console.log("Teacher status update received:", data);
          setTeachers((prevTeachers) => {
            const existingTeacherIndex = prevTeachers.findIndex(
              (teacher) => teacher._id === data.teacherId
            );

            if (existingTeacherIndex !== -1) {
              // Update existing teacher
              const updatedTeachers = [...prevTeachers];
              updatedTeachers[existingTeacherIndex] = {
                ...updatedTeachers[existingTeacherIndex],
                active: data.active,
                status: data.status,
                location: data.location,
                locationDescription: data.locationDescription || "",
              };
              return updatedTeachers;
            } else if (data.active) {
              // Add new active teacher
              return [
                ...prevTeachers,
                {
                  _id: data.teacherId,
                  name: data.name,
                  subject: data.subject,
                  active: data.active,
                  status: data.status,
                  location: data.location,
                  locationDescription: data.locationDescription || "",
                },
              ];
            }
            return prevTeachers;
          });
        });
      }
    } catch (error) {
      console.error("Socket initialization error:", error);
    }
  };

  const getUserLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        console.log("Location permission denied");
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        timeout: 10000,
      });

      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
    } catch (error) {
      console.error("Location error:", error);
      // Don't show alert for students, just log the error
    }
  };

  const handleTeacherPress = (teacher) => {
    if (!teacher.location) {
      Alert.alert(
        "No Location",
        "This teacher hasn't shared their location yet."
      );
      return;
    }
    navigation.navigate("TeacherMap", { teacher });
  };

  const handlePingTeacher = (teacher) => {
    if (!teacher?._id) {
      return;
    }
    const firstName = teacher?.name?.split(" ")?.[0] || "your teacher";
    socketService.sendStudentPing({
      teacherId: teacher._id,
      studentName: student?.name,
    });
    Alert.alert(
      "Ping Sent",
      `We'll let ${firstName} know you're looking for them.`
    );
  };

  const handleAudioPingTeacher = (teacher) => {
    if (!teacher?._id) {
      return;
    }
    const firstName = teacher?.name?.split(" ")?.[0] || "your teacher";
    socketService.sendStudentAudioPing({
      teacherId: teacher._id,
      studentName: student?.name,
    });
    Alert.alert(
      "Sound Ping Sent",
      `We sent a loud alert to ${firstName}'s phone.`
    );
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadTeachers();
    setRefreshing(false);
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

  const renderTeacherCard = ({ item }) => {
    const distance =
      userLocation && item.location
        ? calculateDistance(
            userLocation.latitude,
            userLocation.longitude,
            item.location.latitude,
            item.location.longitude
          )
        : null;

    return (
      <TouchableOpacity
        style={styles.teacherCard}
        onPress={() => handleTeacherPress(item)}
        activeOpacity={0.8}
      >
        <View style={styles.teacherHeader}>
          <View style={styles.teacherAvatar}>
            <Ionicons name="school" size={24} color={colors.primary[500]} />
          </View>
          <View style={styles.teacherInfo}>
            <Text style={styles.teacherName}>{item.name}</Text>
            <Text style={styles.teacherSubject}>{item.subject}</Text>
            <View style={styles.statusContainer}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: item.active
                      ? colors.accent.success
                      : colors.neutral[400],
                  },
                ]}
              />
              <Text style={styles.statusText}>
                {item.active ? "Online" : "Offline"}
              </Text>
            </View>
          </View>
          <View style={styles.teacherActions}>
            {distance && (
              <View style={styles.distanceContainer}>
                <Ionicons name="walk" size={16} color={colors.text.secondary} />
                <Text style={styles.distanceText}>{Math.round(distance)}m</Text>
              </View>
            )}
            <TouchableOpacity
              style={styles.pingButton}
              onPress={() => handlePingTeacher(item)}
              activeOpacity={0.7}
            >
              <Ionicons
                name="notifications-outline"
                size={18}
                color={colors.primary[500]}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.audioPingButton}
              onPress={() => handleAudioPingTeacher(item)}
              activeOpacity={0.7}
            >
              <Ionicons
                name="musical-notes"
                size={18}
                color={colors.secondary[400]}
              />
            </TouchableOpacity>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.text.muted}
            />
          </View>
        </View>

        <View style={styles.locationDescriptionRow}>
          <Ionicons
            name="navigate"
            size={16}
            color={
              item.locationDescription
                ? colors.primary[500]
                : colors.text.muted
            }
          />
          <Text
            style={
              item.locationDescription
                ? styles.locationDescriptionText
                : styles.locationDescriptionPlaceholder
            }
          >
            {item.locationDescription || "Exact spot not provided"}
          </Text>
        </View>

        {item.status && (
          <View style={styles.statusMessageContainer}>
            <Text style={styles.statusMessage}>{item.status}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  if (!student) {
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
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.profileSection}>
              <View style={styles.avatar}>
                <Ionicons name="person" size={32} color={colors.primary[500]} />
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.studentName}>{student.name}</Text>
                <Text style={styles.studentGrade}>Grade {student.grade}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
            >
              <Ionicons name="log-out" size={24} color={colors.text.primary} />
            </TouchableOpacity>
          </View>

          {/* Teachers Section */}
          <View style={styles.teachersSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Available Teachers</Text>
              <Text style={styles.sectionSubtitle}>
                {teachers.length} teacher{teachers.length !== 1 ? "s" : ""}{" "}
                online
              </Text>
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primary[500]} />
                <Text style={styles.loadingText}>Loading teachers...</Text>
              </View>
            ) : teachers.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons
                  name="school-outline"
                  size={64}
                  color={colors.text.muted}
                />
                <Text style={styles.emptyTitle}>No Teachers Online</Text>
                <Text style={styles.emptySubtitle}>
                  No teachers are currently sharing their location
                </Text>
              </View>
            ) : (
              <FlatList
                data={teachers}
                renderItem={renderTeacherCard}
                keyExtractor={(item) => item._id}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={handleRefresh}
                    colors={[colors.primary[500]]}
                    tintColor={colors.primary[500]}
                  />
                }
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.teachersList}
              />
            )}
          </View>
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

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius["2xl"],
    margin: spacing.lg,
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
    paddingHorizontal: spacing.lg,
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
  studentName: {
    fontSize: typography.xl,
    fontWeight: "bold",
    color: colors.text.inverse,
    marginBottom: spacing.xs,
  },
  studentGrade: {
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

  // Teachers Section
  teachersSection: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  sectionHeader: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography["2xl"],
    fontWeight: "bold",
    color: colors.text.inverse,
    marginBottom: spacing.xs,
  },
  sectionSubtitle: {
    fontSize: typography.base,
    color: colors.text.inverse,
    opacity: 0.8,
  },

  // Teacher Card
  teacherCard: {
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius["2xl"],
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.lg,
  },
  teacherHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  teacherAvatar: {
    width: 50,
    height: 50,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary[50],
    justifyContent: "center",
    alignItems: "center",
    marginRight: spacing.md,
  },
  teacherInfo: {
    flex: 1,
  },
  teacherName: {
    fontSize: typography.lg,
    fontWeight: "bold",
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  teacherSubject: {
    fontSize: typography.base,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  locationDescriptionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.sm,
  },
  locationDescriptionText: {
    marginLeft: spacing.sm,
    fontSize: typography.sm,
    color: colors.text.secondary,
    fontWeight: "600",
  },
  locationDescriptionPlaceholder: {
    marginLeft: spacing.sm,
    fontSize: typography.sm,
    color: colors.text.muted,
    fontStyle: "italic",
  },
  statusContainer: {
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
  teacherActions: {
    alignItems: "flex-end",
  },
  pingButton: {
    padding: spacing.xs,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary[50],
    marginBottom: spacing.sm,
  },
  audioPingButton: {
    padding: spacing.xs,
    borderRadius: borderRadius.full,
    backgroundColor: colors.secondary[50],
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
  },
  distanceContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  distanceText: {
    marginLeft: spacing.xs,
    fontSize: typography.sm,
    color: colors.text.secondary,
    fontWeight: "600",
  },
  statusMessageContainer: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.light,
  },
  statusMessage: {
    fontSize: typography.sm,
    color: colors.text.secondary,
    fontStyle: "italic",
  },

  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius["2xl"],
    padding: spacing["2xl"],
    margin: spacing.lg,
  },
  emptyTitle: {
    fontSize: typography.xl,
    fontWeight: "bold",
    color: colors.text.primary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptySubtitle: {
    fontSize: typography.base,
    color: colors.text.secondary,
    textAlign: "center",
    lineHeight: typography.lineHeight.relaxed * typography.base,
  },

  // Teachers List
  teachersList: {
    paddingBottom: spacing.xl,
  },
});

export default StudentDashboard;
