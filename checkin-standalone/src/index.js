import React from "react";
import ReactDOM from "react-dom";
import { Provider } from "react-redux";
import { store } from "./store";
import App from "./App";
import "antd/dist/antd.css";

// ⭐ FIX: Export store globally để faceServerService có thể dispatch actions
window.__REDUX_STORE__ = store;

ReactDOM.render(
  <Provider store={store}>
    <App />
  </Provider>,
  document.getElementById("root")
);
