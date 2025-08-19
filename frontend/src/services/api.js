const API_BASE_URL = 'http://localhost:5000/api';

export const getOverlays = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/overlays`);
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    console.log('Fetched overlays:', data);
    return data;
  } catch (error) {
    console.error('Error fetching overlays:', error);
    throw new Error(`Failed to fetch overlays: ${error.message}`);
  }
};

export const createOverlay = async (formData) => {
  try {
    // Debug: Log FormData contents
    console.log('Sending overlay data:');
    for (let [key, value] of formData.entries()) {
      console.log('FormData:', key, value);
    }
    
    const response = await fetch(`${API_BASE_URL}/overlays`, {
      method: 'POST',
      body: formData,
      // Don't set Content-Type header - let browser set it with boundary for multipart/form-data
    });
    
    if (!response.ok) {
      let errorMessage;
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || `HTTP error! status: ${response.status}`;
      } catch {
        errorMessage = `HTTP error! status: ${response.status}`;
      }
      throw new Error(errorMessage);
    }
    
    const result = await response.json();
    console.log('Created overlay:', result);
    return result;
  } catch (error) {
    console.error('Error creating overlay:', error);
    throw error;
  }
};

export const deleteOverlay = async (id) => {
  try {
    const response = await fetch(`${API_BASE_URL}/overlays/${id}`, {
      method: 'DELETE',
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error deleting overlay:', error);
    throw error;
  }
};

export const updateOverlay = async (id, formData) => {
  try {
    // Debug: Log FormData contents
    console.log('Updating overlay with ID:', id);
    for (let [key, value] of formData.entries()) {
      console.log('FormData:', key, value);
    }
    
    const response = await fetch(`${API_BASE_URL}/overlays/${id}`, {
      method: 'PUT',
      body: formData,
      // Don't set Content-Type header - let browser set it with boundary for multipart/form-data
    });
    
    if (!response.ok) {
      let errorMessage;
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || `HTTP error! status: ${response.status}`;
      } catch {
        errorMessage = `HTTP error! status: ${response.status}`;
      }
      throw new Error(errorMessage);
    }
    
    const result = await response.json();
    console.log('Updated overlay:', result);
    return result;
  } catch (error) {
    console.error('Error updating overlay:', error);
    throw error;
  }
};

// Health check function
export const checkHealth = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    if (!response.ok) {
      throw new Error(`Health check failed: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Health check failed:', error);
    throw error;
  }
};