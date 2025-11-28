import { createStore, combineReducers, applyMiddleware, compose } from "redux";
import thunk from "redux-thunk";
import authReducer from "./redux/auth/reducer";
import captureSessionReducer from "./redux/captureSession/reducer";
import reduxEventEmitter from "./redux/emitter";

const composeEnhancers =
  typeof window === "object" && window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__
    ? window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__({
        // Specify extension's options like name, actionsBlacklist, actionsCreators, serialize...
      })
    : compose;

const rootReducer = combineReducers({
  Auth: authReducer,
  CaptureSession: captureSessionReducer,
});

const store = createStore(
  rootReducer,
  composeEnhancers(applyMiddleware(thunk))
);

// ✅ Wire Redux store vào Event Emitter
// Để các services (như faceServerService) có thể dispatch actions
reduxEventEmitter.setStore(store);

export { store, reduxEventEmitter };
