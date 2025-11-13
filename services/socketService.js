import { io } from "socket.io-client";
import { SOCKET_BASE_URL } from "../config/env";

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.pendingRooms = new Set();
    this.pendingListeners = new Map();
    this.audioSound = null;
  }

  connect(token) {
    if (this.socket && this.isConnected) {
      return this.socket;
    }

    this.socket = io(SOCKET_BASE_URL, {
      auth: {
        token: token,
      },
      transports: ["websocket"],
    });

    this.socket.on("connect", () => {
      console.log("Connected to server");
      this.isConnected = true;
      if (this.pendingRooms.size > 0) {
        this.pendingRooms.forEach((room) => {
          console.log(`Joining pending room on connect: ${room}`);
          this.socket.emit("join", { room });
        });
        this.pendingRooms.clear();
      }
      if (this.pendingListeners.size > 0) {
        this.pendingListeners.forEach((callbacks, event) => {
          callbacks.forEach((cb) => this.socket.on(event, cb));
        });
        this.pendingListeners.clear();
      }
    });

    this.socket.on("disconnect", () => {
      console.log("Disconnected from server");
      this.isConnected = false;
    });

    this.socket.on("connect_error", (error) => {
      console.error("Connection error:", error);
      this.isConnected = false;
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  joinRoom(room) {
    if (this.socket) {
      console.log(`Joining room: ${room}`);
      this.socket.emit("join", { room });
    } else {
      console.log("Socket not connected, cannot join room");
      this.pendingRooms.add(room);
    }
  }

  // Teacher methods
  updateLocation(locationData) {
    if (this.socket) {
      this.socket.emit("teacherLocationUpdate", locationData);
    }
  }

  updateStatus(statusData) {
    if (this.socket) {
      console.log("Emitting teacherStatusUpdate from frontend:", statusData);
      this.socket.emit("teacherStatusUpdate", statusData);
    } else {
      console.log("Socket not connected, cannot emit status update");
    }
  }

  onStudentPing(callback) {
    if (this.socket) {
      this.socket.on("studentPing", callback);
    } else {
      if (!this.pendingListeners.has("studentPing")) {
        this.pendingListeners.set("studentPing", new Set());
      }
      this.pendingListeners.get("studentPing").add(callback);
    }
  }

  offStudentPing() {
    if (this.socket) {
      this.socket.off("studentPing");
    }
    this.pendingListeners.delete("studentPing");
  }

  onStudentAudioPing(callback) {
    if (this.socket) {
      this.socket.on("studentAudioPing", callback);
    } else {
      if (!this.pendingListeners.has("studentAudioPing")) {
        this.pendingListeners.set("studentAudioPing", new Set());
      }
      this.pendingListeners.get("studentAudioPing").add(callback);
    }
  }

  offStudentAudioPing() {
    if (this.socket) {
      this.socket.off("studentAudioPing");
    }
    this.pendingListeners.delete("studentAudioPing");
  }

  // Student methods
  onTeacherLocationUpdate(callback) {
    if (this.socket) {
      this.socket.on("teacherLocationUpdate", callback);
    }
  }

  onTeacherStatusUpdate(callback) {
    if (this.socket) {
      this.socket.on("teacherStatusUpdate", (data) => {
        console.log("Received teacherStatusUpdate:", data);
        callback(data);
      });
    }
  }

  removeTeacherLocationListener() {
    if (this.socket) {
      this.socket.off("teacherLocationUpdate");
    }
  }

  removeTeacherStatusListener() {
    if (this.socket) {
      this.socket.off("teacherStatusUpdate");
    }
  }

  sendStudentPing(data) {
    if (this.socket) {
      this.socket.emit("studentPing", data);
    } else {
      console.log("Socket not connected, cannot send student ping");
    }
  }

  sendStudentAudioPing(data) {
    if (this.socket) {
      this.socket.emit("studentAudioPing", data);
    } else {
      console.log("Socket not connected, cannot send student audio ping");
    }
  }

  // Generic method to remove all listeners
  offTeacherLocationUpdate() {
    this.removeTeacherLocationListener();
  }

  offTeacherStatusUpdate() {
    this.removeTeacherStatusListener();
  }
}

export default new SocketService();
