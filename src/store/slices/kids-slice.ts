import { api } from '@/services/http';
import type { Kid, KidLocationUpdate } from '@/types';
import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';

// ── Thunks ────────────────────────────────────────────────────────────────────

export const fetchKids = createAsyncThunk('kids/fetchAll', () => api<Kid[]>('/api/kids'));

export const addKid = createAsyncThunk(
  'kids/add',
  (data: { name: string; username: string; password: string; age: number; color: string }) =>
    api<Kid>('/api/kids', { method: 'POST', body: JSON.stringify(data) }),
);

export const updateKid = createAsyncThunk(
  'kids/update',
  ({ kid, password }: { kid: Kid; password?: string }) =>
    api<Kid>(`/api/kids/${kid.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: kid.name,
        username: kid.username,
        age: kid.age,
        color: kid.color,
        password,
      }),
    }),
);

export const deleteKid = createAsyncThunk('kids/delete', async (id: string) => {
  await api(`/api/kids/${id}`, { method: 'DELETE' });
  return id;
});

// ── State ─────────────────────────────────────────────────────────────────────

interface KidsState {
  items: Kid[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  saving: boolean;
  deletingId: string | null;
}

const initialState: KidsState = {
  items: [],
  status: 'idle',
  saving: false,
  deletingId: null,
};

// ── Slice ─────────────────────────────────────────────────────────────────────

const kidsSlice = createSlice({
  name: 'kids',
  initialState,
  reducers: {
    kidLocationUpdated: (state, { payload }: PayloadAction<KidLocationUpdate>) => {
      const kid = state.items.find(k => k.id === payload.kidId);
      if (!kid) return;
      kid.coordinate = { latitude: payload.latitude, longitude: payload.longitude };
      kid.lastSeen = payload.timestamp;
      kid.safe = payload.safe;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchKids.pending, state => { state.status = 'loading'; })
      .addCase(fetchKids.fulfilled, (state, { payload }) => {
        state.status = 'succeeded';
        state.items = payload;
      })
      .addCase(fetchKids.rejected, state => { state.status = 'failed'; })

      .addCase(addKid.pending, state => { state.saving = true; })
      .addCase(addKid.fulfilled, (state, { payload }) => {
        state.saving = false;
        state.items.push(payload);
      })
      .addCase(addKid.rejected, state => { state.saving = false; })

      .addCase(updateKid.pending, state => { state.saving = true; })
      .addCase(updateKid.fulfilled, (state, { payload }) => {
        state.saving = false;
        const i = state.items.findIndex(k => k.id === payload.id);
        if (i !== -1) state.items[i] = payload;
      })
      .addCase(updateKid.rejected, state => { state.saving = false; })

      .addCase(deleteKid.pending, (state, { meta }) => { state.deletingId = meta.arg; })
      .addCase(deleteKid.fulfilled, (state, { payload }) => {
        state.deletingId = null;
        state.items = state.items.filter(k => k.id !== payload);
      })
      .addCase(deleteKid.rejected, state => { state.deletingId = null; });
  },
});

export const { kidLocationUpdated } = kidsSlice.actions;
export default kidsSlice.reducer;
