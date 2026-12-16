import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/docs';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

/**
 * Extracts a human-readable error message from Axios / backend error responses.
 */
export const extractApiError = (error) => {
  if (error?.response) {
    const { data, status } = error.response;
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
      return data.errors.join('. ');
    }
    if (data?.message) {
      return data.message;
    }
    return `Request failed with status ${status}.`;
  }

  if (error?.request) {
    return 'Unable to reach the DocuMint API server. Verify the backend is running on http://localhost:5000.';
  }

  return error?.message || 'An unexpected error occurred.';
};

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = extractApiError(error);
    const normalizedError = new Error(message);
    normalizedError.status = error?.response?.status;
    normalizedError.details = error?.response?.data?.errors;
    return Promise.reject(normalizedError);
  }
);

export const fetchDocuments = async (filters = {}) => {
  const params = {};
  if (filters.category && filters.category !== 'All') {
    params.category = filters.category;
  }
  if (filters.status && filters.status !== 'All') {
    params.status = filters.status;
  }
  if (filters.search && filters.search.trim()) {
    params.search = filters.search.trim();
  }

  const response = await apiClient.get('', { params });
  return response.data?.data ?? [];
};

export const fetchDocumentById = async (id) => {
  const response = await apiClient.get(`/${id}`);
  return response.data?.data;
};

export const createDocument = async (payload) => {
  const response = await apiClient.post('', payload);
  return response.data?.data;
};

export const updateDocument = async (id, payload) => {
  const response = await apiClient.put(`/${id}`, payload);
  return response.data?.data;
};

export const deleteDocument = async (id) => {
  const response = await apiClient.delete(`/${id}`);
  return response.data;
};

export default apiClient;

