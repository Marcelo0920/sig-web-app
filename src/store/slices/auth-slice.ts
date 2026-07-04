import { api, setAuthToken } from '@/services/http';
import { clearSession, loadSession, saveSession } from '@/services/session';
import { disconnectSocket } from '@/services/socket';
import type { AuthUser } from '@/types';
import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface AuthResponse {
  token: string;
  user: AuthUser;
}

// ── Thunks ────────────────────────────────────────────────────────────────────

export const login = createAsyncThunk(
  'auth/login',
  async (data: { identifier: string; password: string }) => {
    const res = await api<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.user.role !== 'parent') {
      throw new Error('Solo los padres pueden acceder al panel web');
    }
    setAuthToken(res.token);
    saveSession({ token: res.token, user: res.user });
    return res;
  },
);

export const register = createAsyncThunk(
  'auth/register',
  async (data: { name: string; email: string; password: string }) => {
    const res = await api<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    setAuthToken(res.token);
    saveSession({ token: res.token, user: res.user });
    return res;
  },
);

// ── State ─────────────────────────────────────────────────────────────────────

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  error: string | null;
}

// Web sessions rehydrate synchronously from localStorage
const stored = loadSession();
if (stored) setAuthToken(stored.token);

const initialState: AuthState = {
  user: stored?.user ?? null,
  token: stored?.token ?? null,
  loading: false,
  error: null,
};

// ── Slice ─────────────────────────────────────────────────────────────────────

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: state => {
      setAuthToken(null);
      disconnectSocket();
      clearSession();
      state.user = null;
      state.token = null;
      state.error = null;
    },
    clearAuthError: state => {
      state.error = null;
    },
  },
  extraReducers: builder => {
    const pending = (state: AuthState) => {
      state.loading = true;
      state.error = null;
    };
    const fulfilled = (state: AuthState, { payload }: PayloadAction<AuthResponse>) => {
      state.loading = false;
      state.user = payload.user;
      state.token = payload.token;
    };
    const rejected = (state: AuthState, { error }: { error: { message?: string } }) => {
      state.loading = false;
      state.error = error.message ?? 'Error de conexión';
    };

    builder
      .addCase(login.pending, pending)
      .addCase(login.fulfilled, fulfilled)
      .addCase(login.rejected, rejected)
      .addCase(register.pending, pending)
      .addCase(register.fulfilled, fulfilled)
      .addCase(register.rejected, rejected);
  },
});

export const { logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
