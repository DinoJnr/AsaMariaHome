import axiosInstance from '../axiosInstance';

export const createPropertyApi = async (propertyData, imageFiles = []) => {
  try {
    if (imageFiles && imageFiles.length > 0) {
      const formData = new FormData();

      Object.keys(propertyData).forEach((key) => {
        if (key === 'features' && Array.isArray(propertyData[key])) {
          formData.append('features', JSON.stringify(propertyData[key]));
        } else if (propertyData[key] !== null && propertyData[key] !== undefined) {
          formData.append(key, propertyData[key]);
        }
      });

      imageFiles.forEach((file) => {
        formData.append('images', file);
      });

      const response = await axiosInstance.post('/agent/properties', formData, {
        headers: {
          'Content-Type': undefined,
        },
      });
      return response.data;
    }

    const response = await axiosInstance.post('/agent/properties', propertyData);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getAgentPropertiesApi = async () => {
  const response = await axiosInstance.get('/agent/properties');
  return response.data;
};

export const getAgentPropertyByIdApi = async (id) => {
  const response = await axiosInstance.get(`/agent/properties/${id}`);
  return response.data;
};

export const updatePropertyApi = async (id, updatedData) => {
  const response = await axiosInstance.put(`/agent/properties/${id}`, updatedData);
  return response.data;
};

export const deletePropertyApi = async (id) => {
  const response = await axiosInstance.delete(`/agent/properties/${id}`);
  return response.data;
};