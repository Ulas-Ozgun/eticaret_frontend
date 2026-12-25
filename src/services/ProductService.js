import apiClient from "./apiClient.js";
import { API_URL } from "../config/api.js";

export const getProduct = async (id) => {
  const response = await apiClient.get(`${API_URL}/Product/${id}`);
  return response.data;
};

export const getRelatedProducts = async (id, limit = 10) => {
  const response = await apiClient.get(
    `${API_URL}/Product/${id}/related?limit=${limit}`
  );
  return response.data;
};

export const getDiscountedProducts = async (limit = 20) => {
  const response = await apiClient.get(
    `${API_URL}/Product/discounted?limit=${limit}`
  );
  return response.data;
};

export const getPendingProducts = async () => {
  const response = await apiClient.get(`${API_URL}/Product/pending`);
  return response.data;
};
