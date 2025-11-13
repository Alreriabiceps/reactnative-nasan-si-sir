import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  Dimensions,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import * as Location from "expo-location";
import socketService from "../services/socketService";

const { width, height } = Dimensions.get("window");

const TeacherMapScreen = ({ navigation, route }) => {
  const { teacher } = route.params;
  const [teacherLocation, setTeacherLocation] = useState(teacher.location);
  const [userLocation, setUserLocation] = useState(null);
  const [showDirections, setShowDirections] = useState(false);
  const [directions, setDirections] = useState(null);
  const [mapKey, setMapKey] = useState(0);
  const [distance, setDistance] = useState(null);
  const hasValidTeacherLocation =
    typeof teacherLocation?.latitude === "number" &&
    typeof teacherLocation?.longitude === "number";
  const formatCoordinate = (value) =>
    typeof value === "number" ? value.toFixed(6) : "N/A";
  const [region, setRegion] = useState({
    latitude:
      typeof teacher.location?.latitude === "number"
        ? teacher.location.latitude
        : 14.6042,
    longitude:
      typeof teacher.location?.longitude === "number"
        ? teacher.location.longitude
        : 120.9822,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });

  useEffect(() => {
    // Listen for real-time location updates
    socketService.onTeacherLocationUpdate((data) => {
      if (data.teacherId === teacher._id) {
        setTeacherLocation(data.location);

        if (
          typeof data.location?.latitude === "number" &&
          typeof data.location?.longitude === "number"
        ) {
          setRegion((prev) => ({
            ...prev,
            latitude: data.location.latitude,
            longitude: data.location.longitude,
          }));
        }
      }
    });

    return () => {
      socketService.removeTeacherLocationListener();
    };
  }, [teacher._id]);

  const handleCenterMap = () => {
    if (
      typeof teacherLocation?.latitude === "number" &&
      typeof teacherLocation?.longitude === "number"
    ) {
      setRegion((prev) => ({
        ...prev,
        latitude: teacherLocation.latitude,
        longitude: teacherLocation.longitude,
      }));
    }
  };

  const getDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radius of the Earth in kilometers
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    return distance;
  };

  const openInMaps = () => {
    if (teacherLocation) {
      const url = `https://www.google.com/maps?q=${teacherLocation.latitude},${teacherLocation.longitude}`;
      Linking.openURL(url);
    }
  };

  const getUserLocation = async () => {
    try {
      // Request location permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        throw new Error(
          "Location permission denied. Please allow location access to get directions."
        );
      }

      // Get current location with fallback accuracy
      let location;
      try {
        location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
          timeout: 10000,
        });
      } catch (highAccuracyError) {
        console.log("High accuracy failed, trying balanced accuracy...");
        location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
          timeout: 15000,
        });
      }

      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
    } catch (error) {
      throw error;
    }
  };

  const getDirections = async () => {
    try {
      if (!teacherLocation) {
        Alert.alert("Error", "Teacher location not available");
        return;
      }

      const location = await getUserLocation();
      setUserLocation(location);
      setShowDirections(true);

      // Force WebView to reload with new location data
      setMapKey((prev) => prev + 1);
    } catch (error) {
      Alert.alert(
        "Error",
        "Could not get your location. Please enable location services in your device settings."
      );
    }
  };

  const toggleDirections = () => {
    if (showDirections) {
      setShowDirections(false);
      setDirections(null);
    } else {
      getDirections();
    }
  };

  const generateMapHTML = () => {
    if (
      typeof teacherLocation?.latitude !== "number" ||
      typeof teacherLocation?.longitude !== "number"
    ) {
      return "";
    }

    const { latitude, longitude } = teacherLocation;
    const userLocationData = userLocation
      ? {
          lat: userLocation.latitude,
          lng: userLocation.longitude,
        }
      : null;

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
          <style>
            body, html { margin: 0; padding: 0; height: 100%; background: #f5f5f5; }
            .map-container { 
              height: 100%; 
              width: 100%; 
              position: relative;
              display: flex;
              flex-direction: column;
            }
            #map {
              flex: 1;
              width: 100%;
              height: 100%;
            }
            .directions-panel {
              position: absolute;
              top: 10px;
              right: 10px;
              background: white;
              padding: 10px;
              border-radius: 8px;
              box-shadow: 0 2px 10px rgba(0,0,0,0.3);
              z-index: 1000;
            }
            .directions-btn {
              background: #333;
              color: white;
              border: none;
              padding: 8px 16px;
              border-radius: 4px;
              cursor: pointer;
              font-size: 14px;
            }
            .directions-btn:hover {
              background: #555;
            }
            .info-panel {
              background: white;
              padding: 15px;
              border-radius: 8px;
              margin: 10px;
              box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            .teacher-info {
              display: flex;
              align-items: center;
              margin-bottom: 10px;
            }
            .teacher-avatar {
              width: 40px;
              height: 40px;
              border-radius: 20px;
              background: #333;
              display: flex;
              align-items: center;
              justify-content: center;
              margin-right: 10px;
              color: white;
              font-size: 20px;
            }
            .teacher-details h3 {
              margin: 0 0 5px 0;
              color: #333;
            }
            .teacher-details p {
              margin: 0;
              color: #666;
              font-size: 14px;
            }
            .location-coords {
              background: #f8f9fa;
              padding: 10px;
              border-radius: 4px;
              font-family: monospace;
              font-size: 12px;
              color: #666;
            }
            .custom-marker {
              background: #333;
              border: 3px solid white;
              border-radius: 50%;
              width: 30px;
              height: 30px;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 16px;
              box-shadow: 0 2px 10px rgba(0,0,0,0.3);
            }
            .user-marker {
              background: #666;
            }
          </style>
        </head>
        <body>
          <div class="map-container">
            <div id="map"></div>
            <div class="directions-panel">
              <button class="directions-btn" onclick="toggleDirections()">
                ${showDirections ? "Hide Directions" : "Get Directions"}
              </button>
            </div>
            <div class="info-panel">
              <div class="teacher-info">
                <div class="teacher-avatar">🎓</div>
                <div class="teacher-details">
                  <h3>${teacher.name}</h3>
                  <p>${teacher.subject} - ${teacher.status}</p>
                ${
                  teacher.locationDescription
                    ? `<p style="margin: 6px 0 0; color: #444;">📍 ${teacher.locationDescription}</p>`
                    : ""
                }
                </div>
              </div>
              <div class="location-coords">
                📍 ${latitude.toFixed(6)}, ${longitude.toFixed(6)}
              </div>
            </div>
          </div>
          <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
          <script>
            let map;
            let teacherMarker;
            let userMarker;
            let showDirections = ${showDirections};
            let userLocationData = ${JSON.stringify(userLocationData)};
            
            function initMap() {
              // Initialize the map
              map = L.map('map').setView([${latitude}, ${longitude}], 16);
              
              // Add OpenStreetMap tiles
              L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
              }).addTo(map);
              
              // Add teacher marker
              teacherMarker = L.marker([${latitude}, ${longitude}], {
                icon: L.divIcon({
                  className: 'custom-marker',
                  html: '🎓',
                  iconSize: [30, 30],
                  iconAnchor: [15, 15]
                })
              }).addTo(map);
              
              // Add popup for teacher
              teacherMarker.bindPopup(\`
                <div style="padding: 10px;">
                  <h3 style="margin: 0 0 5px 0; color: #333;">${
                    teacher.name
                  }</h3>
                  <p style="margin: 0; color: #666;">${teacher.subject}</p>
                  <p style="margin: 5px 0 0 0; color: #888; font-size: 12px;">${
                    teacher.status
                  }</p>
                </div>
              \`);
              
              // Add user marker if location data available
              if (userLocationData) {
                addUserMarker(userLocationData);
              }
            }
            
            function addUserMarker(userLocation) {
              if (userMarker) {
                map.removeLayer(userMarker);
              }
              
              // Calculate distance
              const distance = calculateDistance(
                userLocation.lat, userLocation.lng,
                ${latitude}, ${longitude}
              );
              const distanceText = Math.round(distance) + 'm away';
              
              userMarker = L.marker([userLocation.lat, userLocation.lng], {
                icon: L.divIcon({
                  className: 'custom-marker user-marker',
                  html: '📍',
                  iconSize: [30, 30],
                  iconAnchor: [15, 15]
                })
              }).addTo(map);
              
              userMarker.bindPopup(\`Your Location<br><strong>\${distanceText}</strong>\`);
              
              // Update distance display in React Native
              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'DISTANCE_UPDATE',
                  distance: Math.round(distance)
                }));
              }
              
              // Fit map to show both markers
              const group = new L.featureGroup([teacherMarker, userMarker]);
              map.fitBounds(group.getBounds().pad(0.1));
            }
            
            function calculateDistance(lat1, lon1, lat2, lon2) {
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
            }
            
            function toggleDirections() {
              if (showDirections) {
                showDirections = false;
                document.querySelector('.directions-btn').textContent = 'Get Directions';
                if (userMarker) {
                  map.removeLayer(userMarker);
                  userMarker = null;
                }
                map.setView([${latitude}, ${longitude}], 16);
              } else {
                showDirections = true;
                document.querySelector('.directions-btn').textContent = 'Hide Directions';
                // Request location from React Native
                if (window.ReactNativeWebView) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'REQUEST_LOCATION'
                  }));
                } else {
                  alert('Please enable location services to get directions');
                }
              }
            }
            
            // Initialize map when page loads
            initMap();
          </script>
        </body>
      </html>
    `;
  };

  const handleWebViewMessage = (event) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);

      if (message.type === "REQUEST_LOCATION") {
        // Get location using Expo Location and refresh map
        getUserLocation()
          .then((location) => {
            setUserLocation(location);
            setShowDirections(true);
            setMapKey((prev) => prev + 1);
          })
          .catch((error) => {
            Alert.alert(
              "Error",
              "Could not get your location. Please enable location services."
            );
          });
      } else if (message.type === "DISTANCE_UPDATE") {
        setDistance(message.distance);
      }
    } catch (error) {
      console.log("Error parsing WebView message:", error);
    }
  };

  const mapContent = useMemo(() => generateMapHTML(), [
    teacher,
    teacherLocation,
    showDirections,
    userLocation,
    mapKey,
  ]);

  const IntegratedMap = () => {
    if (Platform.OS === "web") {
      return (
        <View style={styles.mapContainer}>
          <View style={styles.webMapWrapper}>
            <iframe
              key={mapKey}
              srcDoc={mapContent}
              title="Teacher Location Map"
              style={{
                width: "100%",
                height: "100%",
                border: "none",
              }}
            />
          </View>
        </View>
      );
    }

    return (
      <View style={styles.mapContainer}>
        <WebView
          key={mapKey}
          source={{ html: mapContent }}
          style={styles.map}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          renderLoading={() => (
            <View style={styles.mapLoading}>
              <Ionicons name="map" size={48} color="#333" />
              <Text style={styles.mapLoadingText}>Loading Map...</Text>
            </View>
          )}
          onError={(error) => {
            console.log("WebView error:", error);
          }}
          onMessage={handleWebViewMessage}
        />
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={["#333", "#555"]} style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>{teacher.name}</Text>
          <Text style={styles.headerSubtitle}>{teacher.subject}</Text>
        </View>

        <TouchableOpacity style={styles.centerButton} onPress={handleCenterMap}>
          <Ionicons name="locate" size={24} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>

      {/* Map */}
      {hasValidTeacherLocation ? (
        <IntegratedMap />
      ) : (
        <View style={styles.mapFallback}>
          <View style={styles.mapPlaceholder}>
            <Ionicons name="map" size={64} color="#ccc" />
            <Text style={styles.mapPlaceholderText}>No Location Available</Text>
            <Text style={styles.mapPlaceholderSubtext}>
              This teacher has not shared their location yet
            </Text>
          </View>
        </View>
      )}

      {/* Teacher Info Card */}
      <View style={styles.infoCard}>
        <View style={styles.teacherInfo}>
          <View style={styles.teacherAvatar}>
            <Ionicons name="school" size={24} color="#333" />
          </View>
          <View style={styles.teacherDetails}>
            <Text style={styles.teacherName}>{teacher.name}</Text>
            <Text style={styles.teacherSubject}>{teacher.subject}</Text>
            <Text style={styles.teacherStatus}>{teacher.status}</Text>
          {teacher.locationDescription ? (
            <View style={styles.teacherExactLocation}>
              <Ionicons name="navigate" size={16} color="#333" />
              <Text style={styles.teacherExactLocationText}>
                {teacher.locationDescription}
              </Text>
            </View>
          ) : null}
          </View>
        </View>

        {hasValidTeacherLocation && (
          <View style={styles.locationDetails}>
            <View style={styles.locationItem}>
              <Ionicons name="location" size={16} color="#666" />
              <Text style={styles.locationText}>
                Lat: {formatCoordinate(teacherLocation?.latitude)}
              </Text>
            </View>
            <View style={styles.locationItem}>
              <Ionicons name="location" size={16} color="#666" />
              <Text style={styles.locationText}>
                Lng: {formatCoordinate(teacherLocation?.longitude)}
              </Text>
            </View>
            {distance && (
              <View style={styles.distanceItem}>
                <Ionicons name="walk" size={16} color="#333" />
                <Text style={styles.distanceText}>
                  {distance}m away from you
                </Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.lastUpdated}>
          <Ionicons name="time" size={14} color="#999" />
          <Text style={styles.lastUpdatedText}>
            Location updates in real-time
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 50,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  backButton: {
    padding: 8,
    marginRight: 10,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 16,
    color: "#fff",
    opacity: 0.9,
  },
  centerButton: {
    padding: 8,
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  webMapWrapper: {
    flex: 1,
  },
  customMarker: {
    backgroundColor: "#667eea",
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  infoCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  teacherInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  teacherAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#f0f0f0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  teacherDetails: {
    flex: 1,
  },
  teacherName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  teacherSubject: {
    fontSize: 16,
    color: "#333",
    fontWeight: "600",
    marginBottom: 2,
  },
  teacherStatus: {
    fontSize: 14,
    color: "#666",
  },
  teacherExactLocation: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },
  teacherExactLocationText: {
    marginLeft: 8,
    fontSize: 14,
    color: "#333",
    fontStyle: "italic",
  },
  locationDetails: {
    marginBottom: 15,
  },
  locationItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  locationText: {
    marginLeft: 8,
    fontSize: 14,
    color: "#555",
    fontFamily: "monospace",
  },
  distanceItem: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  distanceText: {
    marginLeft: 8,
    fontSize: 16,
    color: "#333",
    fontWeight: "600",
  },
  lastUpdated: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  lastUpdatedText: {
    marginLeft: 8,
    fontSize: 12,
    color: "#999",
  },
  mapFallback: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
  },
  mapPlaceholder: {
    alignItems: "center",
    padding: 40,
  },
  mapPlaceholderText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#666",
    marginTop: 16,
    marginBottom: 8,
  },
  mapPlaceholderSubtext: {
    fontSize: 16,
    color: "#999",
    textAlign: "center",
    marginBottom: 24,
  },
  openMapsButton: {
    backgroundColor: "#333",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
  },
  openMapsText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  mapLoading: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
  },
  mapLoadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#333",
    fontWeight: "600",
  },
});

export default TeacherMapScreen;
