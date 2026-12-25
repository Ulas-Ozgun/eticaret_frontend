import apiClient from "./apiClient.js";
import { API_URL } from "../config/api.js";

export const getUserOrders = async (userId) => {
  const response = await apiClient.get(`${API_URL}/Order/user/${userId}`);
  return response.data;
};

export const getAllOrders = async (sellerId = null) => {
  const response = await apiClient.get(`${API_URL}/Order/all`, {
    params: sellerId ? { sellerId } : {},
  });
  return response.data;
};

export const updateOrderStatus = async (orderId, status, sellerId = null, shipping = {}) => {
  const response = await apiClient.put(
    `${API_URL}/Order/${orderId}`,
    { status, carrier: shipping.carrier, trackingNumber: shipping.trackingNumber },
    { params: sellerId ? { sellerId } : {} }
  );
  return response.data;
};

export const deleteOrder = async (orderId) => {
  const response = await apiClient.delete(`${API_URL}/Order/${orderId}`);
  return response.data;
};

export const cancelOrder = async (orderId) => {
  const response = await apiClient.post(`${API_URL}/Order/${orderId}/cancel`);
  return response.data;
};

export const getAllReviews = async () => {
  const response = await apiClient.get(`${API_URL}/Review/all`);
  return response.data;
};
