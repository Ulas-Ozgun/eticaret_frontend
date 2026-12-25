import apiClient from "./apiClient.js";
import { API_URL } from "../config/api.js";

export const getFavorites = async (userId) => {
  const response = await apiClient.get(`${API_URL}/Favorite/get/${userId}`);
  return response.data;
};

export const addFavorite = async (productId) => {
  const response = await apiClient.post(`${API_URL}/Favorite`, {
    productId: Number(productId),
  });
  return response.data;
};

export const removeFavorite = async (favoriteId) => {
  const response = await apiClient.delete(`${API_URL}/Favorite/${favoriteId}`);
  return response.data;
};

export const toggleFavorite = async (productId) => {
  const response = await apiClient.post(`${API_URL}/Favorite/toggle`, {
    productId: Number(productId),
  });
  return response.data;
};

export const getFavoriteIds = async () => {
  const response = await apiClient.get(`${API_URL}/Favorite/ids`);
  return response.data || [];
};

export const getFavoriteCount = async () => {
  const response = await apiClient.get(`${API_URL}/Favorite/count`);
  return response.data?.count || 0;
};
