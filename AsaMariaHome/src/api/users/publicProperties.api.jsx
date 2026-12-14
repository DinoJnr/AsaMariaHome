import axiosInstance from '../axiosInstance';

/**
 * Fetch all public marketplace properties with optional query filters.
 * Endpoint: GET /properties (or /public/properties)
 */
export const getPublicPropertiesApi = async (params = {}) => {
  try {
    const response = await axiosInstance.get('/user/properties', { params });
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Fetch public single property details by ID.
 * Endpoint: GET /properties/:id
 */
export const getPublicPropertyByIdApi = async (id) => {
  try {
    const response = await axiosInstance.get(`/user/properties/${id}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};