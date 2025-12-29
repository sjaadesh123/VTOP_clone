import axios from "axios";

const API = "http://localhost:5000";

/* =========================
   SIGN UP
   ========================= */
export const signup = (email, password, role) => {
  return axios.post(`${API}/signup`, {
    email,
    password,
    role,
  });
};

/* =========================
   LOGIN
   ========================= */
export const login = async (email, password) => {
  const res = await axios.post(`${API}/login`, {
    email,
    password,
  });

  // Store JWT and role
  localStorage.setItem("token", res.data.token);
  localStorage.setItem("role", res.data.role);

  return res.data;
};

/* =========================
   LOGOUT
   ========================= */
export const logout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
};

/* =========================
   HELPERS
   ========================= */
export const getToken = () => {
  return localStorage.getItem("token");
};

export const getRole = () => {
  return localStorage.getItem("role");
};

export const isAuthenticated = () => {
  return !!localStorage.getItem("token");
};


