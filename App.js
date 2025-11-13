import React, { useState, useEffect } from "react";
import {
  NavigationContainer,
  NavigationIndependentTree,
} from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { View, ActivityIndicator, StyleSheet, StatusBar } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { authService } from "./services/api";

// Import screens
import AuthScreen from "./screens/AuthScreen";
import LoginScreen from "./screens/LoginScreen";
import RegisterScreen from "./screens/RegisterScreen";
import TeacherDashboard from "./screens/TeacherDashboard";
import StudentDashboard from "./screens/StudentDashboard";
import TeacherMapScreen from "./screens/TeacherMapScreen";

const Stack = createStackNavigator();

const App = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userType, setUserType] = useState(null);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const userData = await authService.getStoredUser();
      if (userData) {
        setIsAuthenticated(true);
        setUserType(userData.userType);
      }
    } catch (error) {
      console.error("Auth check error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAuthSuccess = (userType) => {
    setIsAuthenticated(true);
    setUserType(userType);
  };

  const handleLogout = async () => {
    await authService.logout();
    setIsAuthenticated(false);
    setUserType(null);
  };

  if (isLoading) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.loadingContainer}>
          <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />
          <ActivityIndicator size="large" color="#333" />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#000"
        translucent={true}
        hidden={false}
      />
      <NavigationIndependentTree>
        <NavigationContainer key={`${isAuthenticated}-${userType}`}>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              gestureEnabled: true,
              cardStyleInterpolator: ({ current, layouts }) => {
                return {
                  cardStyle: {
                    transform: [
                      {
                        translateX: current.progress.interpolate({
                          inputRange: [0, 1],
                          outputRange: [layouts.screen.width, 0],
                        }),
                      },
                    ],
                  },
                };
              },
            }}
          >
            {!isAuthenticated ? (
              <>
                <Stack.Screen name="Auth">
                  {(props) => <AuthScreen {...props} />}
                </Stack.Screen>
                <Stack.Screen name="Login">
                  {(props) => (
                    <LoginScreen {...props} onAuthSuccess={handleAuthSuccess} />
                  )}
                </Stack.Screen>
                <Stack.Screen name="Register">
                  {(props) => (
                    <RegisterScreen
                      {...props}
                      onAuthSuccess={handleAuthSuccess}
                    />
                  )}
                </Stack.Screen>
              </>
            ) : (
              <>
                {userType === "teacher" ? (
                  <Stack.Screen name="TeacherDashboard">
                    {(props) => (
                      <TeacherDashboard {...props} onLogout={handleLogout} />
                    )}
                  </Stack.Screen>
                ) : (
                  <>
                    <Stack.Screen name="StudentDashboard">
                      {(props) => (
                        <StudentDashboard {...props} onLogout={handleLogout} />
                      )}
                    </Stack.Screen>
                    <Stack.Screen
                      name="TeacherMap"
                      component={TeacherMapScreen}
                      options={{
                        headerShown: false,
                        presentation: "modal",
                      }}
                    />
                  </>
                )}
              </>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </NavigationIndependentTree>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
  },
});

export default App;
