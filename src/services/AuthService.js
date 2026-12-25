import apiClient from "./apiClient.js";
import { API_AUTH_URL } from "../config/api.js";
import { saveSession } from "./session.js";

export const getRegisterChallenge = async () => {
  const response = await apiClient.get(`${API_AUTH_URL}/register-challenge`);
  return response.data;
};

export const registerUser = async (name, email, password, challenge) => {
  const response = await apiClient.post(`${API_AUTH_URL}/register`, {
    name,
    email,
    password,
    challengeId: challenge.challengeId,
    challengeAnswer: challenge.challengeAnswer,
    website: challenge.website || "",
  });
  return response.data;
};

export const loginUser = async (email, password) => {
  const response = await apiClient.post(`${API_AUTH_URL}/login`, {
    email,
    password,
  });
  return response.data;
};

export const persistAuth = (data) => {
  saveSession(data);
};

export const logoutUser = async () => {
  try {
    await apiClient.post(`${API_AUTH_URL}/logout`);
  } catch {
    /* session still cleared by caller */
  }
};

export const getMe = async () => {
  const response = await apiClient.get(`${API_AUTH_URL}/me`);
  return response.data;
};

export const updateMe = async (name) => {
  const response = await apiClient.put(`${API_AUTH_URL}/me`, { name });
  return response.data;
};

export const changePassword = async (currentPassword, newPassword) => {
  const response = await apiClient.post(`${API_AUTH_URL}/change-password`, {
    currentPassword,
    newPassword,
  });
  return response.data;
};

export const forgotPassword = async (email) => {
  const response = await apiClient.post(`${API_AUTH_URL}/forgot-password`, { email });
  return response.data;
};

export const resetPassword = async (email, token, newPassword) => {
  const response = await apiClient.post(`${API_AUTH_URL}/reset-password`, {
    email,
    token,
    newPassword,
  });
  return response.data;
};

export const requestSeller = async () => {
  const response = await apiClient.post(`${API_AUTH_URL}/seller-request`);
  return response.data;
};

export const getSellerRequests = async () => {
  const response = await apiClient.get(`${API_AUTH_URL}/seller-requests`);
  return response.data;
};

export const approveSeller = async (id) => {
  const response = await apiClient.post(`${API_AUTH_URL}/seller-requests/${id}/approve`);
  return response.data;
};

export const rejectSeller = async (id) => {
  const response = await apiClient.post(`${API_AUTH_URL}/seller-requests/${id}/reject`);
  return response.data;
};
