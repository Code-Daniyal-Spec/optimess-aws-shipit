// API Service Layer for OptiMess
const RAW_URL = import.meta.env.VITE_API_URL || 'https://aqjtiet6aedetpenpxn425ml2y0wwuhu.lambda-url.ap-southeast-2.on.aws/';
export const API_BASE_URL = RAW_URL.endsWith('/') ? RAW_URL.slice(0, -1) : RAW_URL;

const TOKEN_KEY = 'optimess_auth_token';
const USER_KEY = 'optimess_auth_user';

export const authStorage = {
  getToken: () => localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY),
  getUser: () => {
    try {
      const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  saveSession: (token, user, remember = true) => {
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(TOKEN_KEY, token);
    storage.setItem(USER_KEY, JSON.stringify(user));
  },
  clearSession: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  }
};

async function apiRequest(path, method = 'GET', body = null) {
  const url = `${API_BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json'
  };

  const token = authStorage.getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const options = {
    method,
    headers
  };

  if (body !== null) {
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(url, options);
    let data;
    try {
      data = await response.json();
    } catch {
      data = { raw: await response.text() };
    }

    if (!response.ok) {
      const errorMsg = data.error || data.message || `Request failed with status ${response.status}`;
      const err = new Error(errorMsg);
      err.status = response.status;
      err.data = data;
      throw err;
    }

    return data;
  } catch (err) {
    if (err.name === 'TypeError' && err.message.includes('fetch')) {
      throw new Error(`Cannot connect to OptiMess API at ${API_BASE_URL}. Please check internet or AWS status.`);
    }
    throw err;
  }
}

export const api = {
  // Health & Service Check
  getHealth: () => apiRequest('/health'),

  // Authentication
  login: async (roll_no, password) => {
    const res = await apiRequest('/auth/login', 'POST', { roll_no, password });
    if (res.token && res.user) {
      authStorage.saveSession(res.token, res.user);
    }
    return res;
  },

  // Meals & Bookings
  getMeals: (roll_no = null) => {
    const query = roll_no ? `?roll_no=${encodeURIComponent(roll_no)}` : '';
    return apiRequest(`/meals${query}`);
  },

  optIn: (meal_id, demo_override = false) => {
    return apiRequest('/meals/opt-in', 'POST', { meal_id, demo_override });
  },

  optOut: (meal_id, demo_override = false) => {
    return apiRequest('/meals/opt-out', 'POST', { meal_id, demo_override });
  },

  // Staff QR Scanner & Redemption
  scanQr: (qr_token) => {
    return apiRequest('/meals/scan', 'POST', { qr_token });
  },

  // Reviews & Amazon Comprehend
  submitReview: (meal_id, rating, comment) => {
    return apiRequest('/meals/review', 'POST', { meal_id, rating, comment });
  },

  // Admin & Dashboard
  getDashboard: () => apiRequest('/dashboard'),

  updateMenu: (meal_id, updates) => {
    return apiRequest('/meals/update-menu', 'POST', { meal_id, ...updates });
  }
};
