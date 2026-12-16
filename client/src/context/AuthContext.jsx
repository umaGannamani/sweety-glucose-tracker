
import { useState } from "react";
import AuthContext from "./AuthContextBase";
import api from "../services/api";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sweety_user")) || null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(
    () => localStorage.getItem("sweety_token") || null
  );

  // Login
  const login = async (email, password) => {
    const response = await api.post("/auth/login", {
      email,
      password,
    });

    const { token: newToken, user: loggedInUser } = response.data;

    localStorage.setItem("sweety_token", newToken);
    localStorage.setItem(
      "sweety_user",
      JSON.stringify(loggedInUser)
    );

    setToken(newToken);
    setUser(loggedInUser);

    return response.data;
  };

  // Register
  const register = async (name, email, password) => {
    const response = await api.post("/auth/register", {
      name,
      email,
      password,
    });

    const { token: newToken, user: registeredUser } = response.data;

    localStorage.setItem("sweety_token", newToken);
    localStorage.setItem(
      "sweety_user",
      JSON.stringify(registeredUser)
    );

    setToken(newToken);
    setUser(registeredUser);

    return response.data;
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("sweety_token");
    localStorage.removeItem("sweety_user");

    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        logout,
        isAuthenticated: Boolean(token),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};