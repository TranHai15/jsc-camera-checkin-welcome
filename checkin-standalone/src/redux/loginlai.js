// useHandleLoginToken.js
import { useDispatch } from "react-redux";
import { apiPost } from "../services/api";
import { saveAuthData } from "../utils/auth";
import settings from "../config/settings";

const apiUrl = {
  dangnhap: settings.apiInOut + "Nguoidung/DangNhap",
};

export const useHandleLoginToken = () => {
  const dispatch = useDispatch();

  const handleLoginToken = (username, password) => {
    localStorage.removeItem("access_token");

    apiPost(apiUrl.dangnhap, {
      UserName: username,
      Password: password,
    })
      .then((response) => {
        const dataLogin = response.data;
        const user = dataLogin.User || dataLogin.Data?.User;
        const token = user?.Token;
        if (user && token) {
          saveAuthData(user, token);
          dispatch(authActions.loginSuccess(user, token));
        }
      })
      .catch((error) => {
        console.log("login retry error:", error);
      });
  };

  return { handleLoginToken };
};
