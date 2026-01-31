import { toast } from './toast';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

/**
 * Handle API response with proper error handling
 */
const handleResponse = async (response) => {
  let data;
  
  try {
    data = await response.json();
  } catch (error) {
    // If response is not JSON
    throw new Error('Invalid response format from server');
  }

  if (!response.ok) {
    // ✅ FIX: Handle 401 Unauthorized without infinite loop
    if (response.status === 401) {
      console.warn('Unauthorized access - Token may be expired');
      
      // Only redirect/clear if we are NOT already on the login page
      if (window.location.pathname !== '/login') {
        localStorage.clear();
        window.location.href = '/login';
        // We return here to stop execution, but the toast in catch block will likely handle the UI
        throw new Error('Session expired. Please login again.');
      }
      
      // If we ARE on login page, just throw error (don't refresh)
      throw new Error(data.message || 'Invalid credentials');
    }

    // Handle other errors
    throw new Error(data.message || `HTTP error! status: ${response.status}`);
  }

  return {
    success: true,
    data: data.data || data,
    message: data.message || 'Success'
  };
};

/**
 * Get authentication headers
 */
const getAuthHeaders = () => {
  const token = localStorage.getItem('accesstoken');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

/**
 * GET request
 */
export const getData = async (endpoint, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...options.headers,
      },
      ...options,
    });

    return await handleResponse(response);
  } catch (error) {
    console.error('GET API Error:', error);
    return {
      success: false,
      message: error.message || 'Network error occurred'
    };
  }
};

/**
 * POST request
 */
export const postData = async (endpoint, body = {}, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...options.headers,
      },
      body: JSON.stringify(body),
      ...options,
    });

    return await handleResponse(response);
  } catch (error) {
    console.error('POST API Error:', error);
    return {
      success: false,
      message: error.message || 'Failed to process request'
    };
  }
};

/**
 * POST with FormData (for file uploads)
 */
export const postFormData = async (endpoint, formData, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
        ...options.headers,
      },
      body: formData,
      ...options,
    });

    return await handleResponse(response);
  } catch (error) {
    console.error('POST FormData Error:', error);
    return {
      success: false,
      message: error.message || 'Failed to upload file'
    };
  }
};

/**
 * PUT request
 */
export const putData = async (endpoint, body = {}, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...options.headers,
      },
      body: JSON.stringify(body),
      ...options,
    });

    return await handleResponse(response);
  } catch (error) {
    console.error('PUT API Error:', error);
    return {
      success: false,
      message: error.message || 'Failed to update'
    };
  }
};

/**
 * PATCH request
 */
export const patchData = async (endpoint, body = {}, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...options.headers,
      },
      body: JSON.stringify(body),
      ...options,
    });

    return await handleResponse(response);
  } catch (error) {
    console.error('PATCH API Error:', error);
    return {
      success: false,
      message: error.message || 'Failed to update'
    };
  }
};

/**
 * DELETE request
 */
export const deleteData = async (endpoint, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...options.headers,
      },
      ...options,
    });

    return await handleResponse(response);
  } catch (error) {
    console.error('DELETE API Error:', error);
    return {
      success: false,
      message: error.message || 'Failed to delete'
    };
  }
};

/**
 * Get current user from localStorage
 */
export const getCurrentUser = () => {
  try {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  } catch (error) {
    console.error('Error parsing user data:', error);
    return null;
  }
};

/**
 * Get user type/role
 */
export const getUserType = () => {
  const user = getCurrentUser();
  return user?.role || null;
};

/**
 * Check if user is authenticated
 */
export const isAuthenticated = () => {
  const token = localStorage.getItem('accesstoken');
  const user = localStorage.getItem('user');
  return !!(token && user);
};

/**
 * Logout user
 */
export const logout = () => {
  localStorage.removeItem('accesstoken');
  localStorage.removeItem('user');
  localStorage.removeItem('userType');
  window.location.href = '/login';
};

/**
 * Update stored user data
 */
export const updateStoredUser = (userData) => {
  try {
    const currentUser = getCurrentUser();
    const updatedUser = { ...currentUser, ...userData };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    return true;
  } catch (error) {
    console.error('Error updating user data:', error);
    return false;
  }
};

export default {
  getData,
  postData,
  postFormData,
  putData,
  patchData,
  deleteData,
  getCurrentUser,
  getUserType,
  isAuthenticated,
  logout,
  updateStoredUser
};
