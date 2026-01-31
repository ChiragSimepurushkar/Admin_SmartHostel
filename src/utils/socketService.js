import { io } from 'socket.io-client';
import { toast } from './toast';

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
    this.connected = false;
  }

  /**
   * Connect to Socket.IO server
   */
  connect() {
    const token = localStorage.getItem('accesstoken');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    if (!token) {
      console.warn('No auth token found. Socket connection skipped.');
      return;
    }

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

    try {
      this.socket = io(SOCKET_URL, {
        auth: {
          token,
          hostelId: user.hostel?._id || user.hostelId,
        },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
        transports: ['websocket', 'polling'],
      });

      this.setupEventListeners();
      this.setupRoomListeners();
      
    } catch (error) {
      console.error('Socket connection error:', error);
      toast.error('Failed to establish real-time connection');
    }
  }

  /**
   * Setup default socket event listeners
   */
  setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      this.connected = true;
      console.log('✅ Socket connected:', this.socket.id);
      toast.success('Real-time connection established', { autoClose: 2000 });
    });

    this.socket.on('disconnect', (reason) => {
      this.connected = false;
      console.log('❌ Socket disconnected:', reason);
      
      if (reason === 'io server disconnect') {
        // Server disconnected, reconnect manually
        setTimeout(() => this.socket?.connect(), 1000);
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      this.connected = false;
    });

    this.socket.on('reconnect', (attemptNumber) => {
      this.connected = true;
      console.log(`🔄 Reconnected after ${attemptNumber} attempts`);
      toast.info('Reconnected successfully', { autoClose: 2000 });
    });

    this.socket.on('reconnect_attempt', (attemptNumber) => {
      console.log(`🔄 Reconnection attempt ${attemptNumber}...`);
    });

    this.socket.on('reconnect_failed', () => {
      console.error('❌ Reconnection failed');
      toast.error('Failed to reconnect. Please refresh the page.');
    });
  }

  /**
   * Setup application-specific room listeners
   */
  setupRoomListeners() {
    if (!this.socket) return;

    // Issue Events
    this.socket.on('new_issue', (data) => {
      console.log('📋 New issue created:', data);
      toast.info(`New issue: ${data.issue?.title}`, { autoClose: 4000 });
      this.triggerListeners('new_issue', data);
    });

    this.socket.on('issue_updated', (data) => {
      console.log('📝 Issue updated:', data);
      toast.info(`Issue updated: ${data.title || 'Unknown'}`, { autoClose: 3000 });
      this.triggerListeners('issue_updated', data);
    });

    this.socket.on('issue_assigned', (data) => {
      console.log('👤 Issue assigned:', data);
      toast.success(`Issue assigned to ${data.assignedTo?.fullName}`, { autoClose: 3000 });
      this.triggerListeners('issue_assigned', data);
    });

    this.socket.on('status_changed', (data) => {
      console.log('🔄 Issue status changed:', data);
      toast.info(`Status changed to ${data.status}`, { autoClose: 3000 });
      this.triggerListeners('status_changed', data);
    });

    // Announcement Events
    this.socket.on('new_announcement', (data) => {
      console.log('📢 New announcement:', data);
      toast.info(`New announcement: ${data.title}`, { autoClose: 4000 });
      this.triggerListeners('new_announcement', data);
    });

    // Comment Events
    this.socket.on('new_comment', (data) => {
      console.log('💬 New comment:', data);
      this.triggerListeners('new_comment', data);
    });

    // Notification Events
    this.socket.on('notification', (data) => {
      console.log('🔔 Notification received:', data);
      toast.info(data.message || 'You have a new notification', { autoClose: 4000 });
      this.triggerListeners('notification', data);
    });

    // Duplicate Detection Events
    this.socket.on('duplicate_issue_detected', (data) => {
      console.log('⚠️ Duplicate issue detected:', data);
      this.triggerListeners('duplicate_issue_detected', data);
    });

    // Reaction Events
    this.socket.on('reaction_updated', (data) => {
      console.log('👍 Reaction updated:', data);
      this.triggerListeners('reaction_updated', data);
    });
  }

  /**
   * Join a specific room
   */
  joinRoom(room) {
    if (!this.socket || !this.connected) {
      console.warn('Socket not connected. Cannot join room:', room);
      return;
    }
    
    this.socket.emit('join_room', room);
    console.log(`✅ Joined room: ${room}`);
  }

  /**
   * Leave a specific room
   */
  leaveRoom(room) {
    if (!this.socket || !this.connected) return;
    
    this.socket.emit('leave_room', room);
    console.log(`❌ Left room: ${room}`);
  }

  /**
   * Subscribe to custom events
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);

    // Return unsubscribe function
    return () => this.off(event, callback);
  }

  /**
   * Unsubscribe from events
   */
  off(event, callback) {
    if (!this.listeners.has(event)) return;
    
    const callbacks = this.listeners.get(event);
    const index = callbacks.indexOf(callback);
    if (index > -1) {
      callbacks.splice(index, 1);
    }
  }

  /**
   * Trigger custom listeners
   */
  triggerListeners(event, data) {
    if (!this.listeners.has(event)) return;
    
    const callbacks = this.listeners.get(event);
    callbacks.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in listener for ${event}:`, error);
      }
    });
  }

  /**
   * Emit event to server
   */
  emit(event, data, callback) {
    if (!this.socket || !this.connected) {
      console.error('Socket not connected. Cannot emit:', event);
      return;
    }
    
    this.socket.emit(event, data, callback);
  }

  /**
   * Disconnect socket
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
      this.listeners.clear();
      console.log('🔌 Socket disconnected');
    }
  }

  /**
   * Check if socket is connected
   */
  isConnected() {
    return this.connected && this.socket?.connected;
  }

  /**
   * Get socket ID
   */
  getSocketId() {
    return this.socket?.id || null;
  }
}

// Export singleton instance
const socketService = new SocketService();
export default socketService;
