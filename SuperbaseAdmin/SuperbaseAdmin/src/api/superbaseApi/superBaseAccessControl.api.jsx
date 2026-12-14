import axiosInstance from '../axiosInstance';

/**
 * Fetch All Provisioned Staff Accounts
 * Endpoint: GET /superbase/access/workers
 */
export const fetchWorkersApi = async () => {
  try {
    const response = await axiosInstance.get('/superbase/access/workers');
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Register New Staff Account
 * Endpoint: POST /superbase/access/workers
 */
export const registerWorkerApi = async (workerData) => {
  try {
    const response = await axiosInstance.post('/superbase/access/workers', workerData);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Update Staff Permissions & Details
 * Endpoint: PUT /superbase/access/workers/:id
 */
export const updateWorkerAccessApi = async (id, workerData) => {
  try {
    const response = await axiosInstance.put(`/superbase/access/workers/${id}`, workerData);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Toggle Account Status (ACTIVE <-> SUSPENDED)
 * Endpoint: PATCH /superbase/access/workers/:id/status
 */
export const toggleWorkerStatusApi = async (id) => {
  try {
    const response = await axiosInstance.patch(`/superbase/access/workers/${id}/status`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Delete Staff Account Permanently
 * Endpoint: DELETE /superbase/access/workers/:id
 */
export const deleteWorkerApi = async (id) => {
  try {
    const response = await axiosInstance.delete(`/superbase/access/workers/${id}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Super Base Partner Directory APIs
 */
// export const getAllPartnersApi = () => axiosInstance.get('/superbase/partners');

// export const togglePartnerVerificationApi = (category, id, isVerified) =>
//   axiosInstance.patch(`/superbase/partners/${encodeURIComponent(category)}/${id}/verify`, { isVerified });

// export const togglePartnerStatusApi = (category, id, status) =>
//   axiosInstance.patch(`/superbase/partners/${encodeURIComponent(category)}/${id}/status`, { status });


export const getAllUsersApi = async () => {
  const response = await axiosInstance.get('/superbase/users');
  return response.data;
};

export const adminUpdateUserApi = async (userId, payload) => {
  const response = await axiosInstance.patch(`/superbase/users/${userId}`, payload);
  return response.data;
};

export const adminDeleteUserApi = async (userId) => {
  const response = await axiosInstance.delete(`/superbase/users/${userId}`);
  return response.data;
};