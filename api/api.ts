const API_URL = process.env.API_URL

console.log('API_URL', API_URL);

// const endpoint = 'data';
// const postData = { key: 'value' };

// customFetch(endpoint, 'POST', postData)
//   .then(data => console.log(data))
//   .catch(error => console.error(error));

/**
 * 
 * @param endpoint 
 * @param method 
 * @param data 
 * @param headers 
 * @returns 
 */

async function customFetch(endpoint, method = 'GET', data = null, headers = {}) {
  const url = `${API_URL}/${endpoint}`;
  
  const fetchConfig = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: data ? JSON.stringify(data) : undefined,
  };

  const response = await fetch(url, fetchConfig);
  if (!response.ok) {
    throw new Error(`HTTP error! Status: ${response.status}`);
  }

  return response.json();
}

export const api = {
  get: (endpoint) => customFetch(endpoint),
  post: (endpoint, data) => customFetch(endpoint, 'POST', data),
  put: (endpoint, data) => customFetch(endpoint, 'PUT', data),
  delete: (endpoint) => customFetch(endpoint, 'DELETE'),
};