import axiosInstance from '../axiosInstance';

export const createContactInquiryApi = async (payload) => {
  const { data } = await axiosInstance.post('/maintenance/inquiries', payload);
  return data;
};