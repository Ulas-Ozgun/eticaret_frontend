import apiClient from "./apiClient.js";
import { API_URL } from "../config/api.js";

export const getCart = async (userId) => {
  const response = await apiClient.get(`${API_URL}/Cart/get/${userId}`);
  return response.data;
};

export const addToCart = async (productId, quantity = 1, selectedSize = "") => {
  const response = await apiClient.post(`${API_URL}/Cart`, {
    productId: Number(productId),
    quantity: Number(quantity),
    selectedSize,
  });
  return response.data;
};

export const updateCartItem = async (itemId, productId, quantity) => {
  const response = await apiClient.put(`${API_URL}/Cart/${itemId}`, {
    productId: Number(productId),
    quantity: Number(quantity),
  });
  return response.data;
};

export const removeCartItem = async (itemId) => {
  const response = await apiClient.delete(`${API_URL}/Cart/${itemId}`);
  return response.data;
};

export const purchaseCart = async (userId, checkout) => {
  const response = await apiClient.post(`${API_URL}/Cart/purchase/${userId}`, checkout);
  return response.data;
};

export const getCartCount = async () => {
  const response = await apiClient.get(`${API_URL}/Cart/count`);
  return response.data?.count || 0;
};
