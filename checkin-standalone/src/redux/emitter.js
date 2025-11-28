/**
 * Redux Event Emitter
 * 
 * Cho phép các services (như faceServerService) dispatch Redux actions
 * mà không cần access trực tiếp vào Redux store object.
 * 
 * Sử dụng Pattern: Event Emitter + Redux integration
 * An toàn cho async, thread-safe (vì JS là single-threaded)
 */

class ReduxEventEmitter {
  constructor() {
    this.store = null;
    this.listeners = {};
  }

  /**
   * Wire the Redux store với emitter
   * Gọi từ store.js sau khi tạo store
   */
  setStore(store) {
    if (!store || typeof store.dispatch !== 'function') {
      console.error('❌ ReduxEventEmitter.setStore: Invalid store object');
      return;
    }
    this.store = store;
    console.log('✅ ReduxEventEmitter: Redux store wired successfully');
  }

  /**
   * Dispatch một Redux action
   * Safe wrapper around store.dispatch()
   */
  dispatch(action) {
    if (!this.store) {
      console.error('❌ ReduxEventEmitter: Store not initialized. Call setStore() first.');
      return;
    }
    try {
      const result = this.store.dispatch(action);
      console.log(`📤 Redux Event Emitted:`, action.type);
      return result;
    } catch (error) {
      console.error('❌ ReduxEventEmitter.dispatch error:', error);
      throw error;
    }
  }

  /**
   * Get current state dari Redux store
   */
  getState() {
    if (!this.store) {
      console.error('❌ ReduxEventEmitter: Store not initialized');
      return null;
    }
    return this.store.getState();
  }

  /**
   * Subscribe to store changes
   * Trả về unsubscribe function
   */
  subscribe(listener) {
    if (!this.store) {
      console.error('❌ ReduxEventEmitter: Store not initialized');
      return () => {};
    }
    return this.store.subscribe(listener);
  }

  /**
   * Custom event listener (not Redux)
   * Hữu ích cho cross-component communication
   */
  on(eventName, callback) {
    if (!this.listeners[eventName]) {
      this.listeners[eventName] = [];
    }
    this.listeners[eventName].push(callback);
    
    // Return unsubscribe function
    return () => {
      this.listeners[eventName] = this.listeners[eventName].filter(cb => cb !== callback);
    };
  }

  /**
   * Emit custom event
   */
  emit(eventName, data) {
    if (!this.listeners[eventName]) {
      return;
    }
    this.listeners[eventName].forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`❌ Error in listener for event "${eventName}":`, error);
      }
    });
  }

  /**
   * Remove all listeners (cleanup)
   */
  removeAllListeners() {
    this.listeners = {};
    console.log('✅ All custom event listeners removed');
  }
}

// Singleton instance
const reduxEventEmitter = new ReduxEventEmitter();

export default reduxEventEmitter;
export { ReduxEventEmitter };
