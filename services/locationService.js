import * as Location from "expo-location";

class LocationService {
  constructor() {
    this.watchId = null;
    this.isTracking = false;
  }

  async requestPermissions() {
    try {
      // Check if location services are enabled
      const servicesEnabled = await Location.hasServicesEnabledAsync();

      if (!servicesEnabled) {
        return {
          servicesEnabled,
          granted: false,
          status: "servicesDisabled",
          canAskAgain: true,
        };
      }

      // Request foreground permissions
      const { status, granted, canAskAgain } =
        await Location.requestForegroundPermissionsAsync();

      return {
        servicesEnabled,
        granted,
        status,
        canAskAgain,
      };
    } catch (error) {
      console.error("Error requesting location permissions:", error);
      return {
        servicesEnabled: false,
        granted: false,
        status: "unknown",
        canAskAgain: false,
        error,
      };
    }
  }

  async getCurrentLocation() {
    try {
      const permissionResult = await this.requestPermissions();

      if (!permissionResult.servicesEnabled) {
        throw new Error(
          "Location services are disabled. Please enable location services in your device settings."
        );
      }

      if (!permissionResult.granted) {
        throw new Error("Location permission not granted");
      }

      // Try with high accuracy first, then fallback to balanced
      let location;
      try {
        location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
          timeout: 10000, // 10 second timeout
        });
      } catch (highAccuracyError) {
        console.log("High accuracy failed, trying balanced accuracy...");
        location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
          timeout: 15000, // 15 second timeout
        });
      }

      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy,
        timestamp: location.timestamp,
      };
    } catch (error) {
      console.error("Error getting current location:", error);
      throw error;
    }
  }

  startLocationTracking(onLocationUpdate, interval = 10000) {
    if (this.isTracking) {
      console.log("Location tracking already active");
      return;
    }

    this.requestPermissions()
      .then((permissionResult) => {
        if (!permissionResult.servicesEnabled) {
          throw new Error(
            "Location services are disabled. Please enable location services in your device settings."
          );
        }

        if (!permissionResult.granted) {
          throw new Error("Location permission not granted");
        }

        this.watchId = Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: interval,
            distanceInterval: 10, // Update every 10 meters
          },
          (location) => {
            const locationData = {
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
              accuracy: location.coords.accuracy,
              timestamp: location.timestamp,
            };
            onLocationUpdate(locationData);
          },
          (error) => {
            console.error("Location tracking error:", error);
            this.isTracking = false;
          }
        );
        this.isTracking = true;
        console.log("Location tracking started");
      })
      .catch((error) => {
        console.error("Error starting location tracking:", error);
        throw error;
      });
  }

  stopLocationTracking() {
    if (this.watchId) {
      this.watchId.then((subscription) => {
        subscription.remove();
        this.watchId = null;
        this.isTracking = false;
        console.log("Location tracking stopped");
      });
    }
  }

  isLocationTracking() {
    return this.isTracking;
  }

  async checkLocationStatus() {
    try {
      const isEnabled = await Location.hasServicesEnabledAsync();
      const { status, granted, canAskAgain } =
        await Location.getForegroundPermissionsAsync();

      return {
        servicesEnabled: isEnabled,
        permissionGranted: granted,
        status: status,
        canAskAgain,
      };
    } catch (error) {
      console.error("Error checking location status:", error);
      return {
        servicesEnabled: false,
        permissionGranted: false,
        status: "unknown",
        canAskAgain: false,
      };
    }
  }
}

export default new LocationService();
