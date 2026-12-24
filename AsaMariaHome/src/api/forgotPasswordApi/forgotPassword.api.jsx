import axiosInstance from '../axiosInstance';

/**
 * Step 1: Request 6-digit OTP email for any portal
 * role: 'USER' | 'AGENT' | 'LEGAL' | 'SERVICE' | 'CONSTRUCTION'
 */
export const requestForgotPasswordOtpApi = async ({ email, role }) => {
  const response = await axiosInstance.post('/forgot-password/request', {
    email,
    role,
  });
  return response.data;
};

/**
 * Step 2: Verify the 6-digit OTP code
 * Returns { success, message, resetToken }
 */
export const verifyForgotPasswordOtpApi = async ({ email, role, otp }) => {
  const response = await axiosInstance.post('/forgot-password/verify', {
    email,
    role,
    otp,
  });
  return response.data;
};

/**
 * Step 3: Set the new password using the verified resetToken
 */
export const resetPasswordWithOtpApi = async ({ email, role, resetToken, newPassword }) => {
  const response = await axiosInstance.post('/forgot-password/reset', {
    email,
    role,
    resetToken,
    newPassword,
  });
  return response.data;
};