import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { API_BASE_URL } from "../config/env";

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add request interceptor to include token
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth Service
export const authService = {
  // Teacher Auth
  registerTeacher: async (teacherData) => {
    try {
      const response = await api.post("/auth/teacher/register", teacherData);
      if (response.data.token) {
        await AsyncStorage.setItem("token", response.data.token);
        await AsyncStorage.setItem("userType", "teacher");
        await AsyncStorage.setItem(
          "userData",
          JSON.stringify(response.data.teacher)
        );
      }
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  loginTeacher: async (credentials) => {
    try {
      const response = await api.post("/auth/teacher/login", credentials);
      if (response.data.token) {
        await AsyncStorage.setItem("token", response.data.token);
        await AsyncStorage.setItem("userType", "teacher");
        await AsyncStorage.setItem(
          "userData",
          JSON.stringify(response.data.teacher)
        );
      }
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Student Auth
  registerStudent: async (studentData) => {
    try {
      const response = await api.post("/auth/student/register", studentData);
      if (response.data.token) {
        await AsyncStorage.setItem("token", response.data.token);
        await AsyncStorage.setItem("userType", "student");
        await AsyncStorage.setItem(
          "userData",
          JSON.stringify(response.data.student)
        );
      }
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  loginStudent: async (credentials) => {
    try {
      const response = await api.post("/auth/student/login", credentials);
      if (response.data.token) {
        await AsyncStorage.setItem("token", response.data.token);
        await AsyncStorage.setItem("userType", "student");
        await AsyncStorage.setItem(
          "userData",
          JSON.stringify(response.data.student)
        );
      }
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Logout
  logout: async () => {
    await AsyncStorage.multiRemove(["token", "userType", "userData"]);
  },

  // Get stored user data
  getStoredUser: async () => {
    try {
      const userType = await AsyncStorage.getItem("userType");
      const userData = await AsyncStorage.getItem("userData");
      const token = await AsyncStorage.getItem("token");

      if (userType && userData && token) {
        return {
          userType,
          userData: JSON.parse(userData),
          token,
        };
      }
      return null;
    } catch (error) {
      return null;
    }
  },
};

// Teacher Service
export const teacherService = {
  getProfile: async () => {
    try {
      const response = await api.get("/teachers/profile");
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  registerPushToken: async (token) => {
    try {
      const response = await api.put("/teachers/push-token", { token });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  toggleActiveStatus: async (active, status) => {
    try {
      const response = await api.put("/teachers/toggle-active", {
        active,
        status,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  updateStatusMessage: async (status) => {
    try {
      const response = await api.put("/teachers/status", { status });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  updateLocationDescription: async (locationDescription) => {
    try {
      const response = await api.put("/teachers/location-description", {
        locationDescription,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  updateLocation: async (latitude, longitude) => {
    try {
      const response = await api.put("/teachers/location", {
        latitude,
        longitude,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  getActiveTeachers: async () => {
    try {
      const response = await api.get("/teachers/active");
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },
};

// Student Service
export const studentService = {
  getProfile: async () => {
    try {
      const response = await api.get("/students/profile");
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },
};

export default api;
