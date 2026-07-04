import { api } from '@/services/http';
import type { Zone } from '@/types';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

// ── Thunks ────────────────────────────────────────────────────────────────────

export const fetchZones = createAsyncThunk('zones/fetchAll', () => api<Zone[]>('/api/zones'));

export const addZone = createAsyncThunk('zones/add', (data: Omit<Zone, 'id'>) =>
  api<Zone>('/api/zones', { method: 'POST', body: JSON.stringify(data) }),
);

export const updateZone = createAsyncThunk('zones/update', (zone: Zone) =>
  api<Zone>(`/api/zones/${zone.id}`, {
    method: 'PUT',
    body: JSON.stringify({ name: zone.name, color: zone.color, coordinates: zone.coordinates }),
  }),
);

export const deleteZone = createAsyncThunk('zones/delete', async (id: string) => {
  await api(`/api/zones/${id}`, { method: 'DELETE' });
  return id;
});

// ── State ─────────────────────────────────────────────────────────────────────

interface ZonesState {
  items: Zone[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  saving: boolean;
  deletingId: string | null;
}

const initialState: ZonesState = {
  items: [],
  status: 'idle',
  saving: false,
  deletingId: null,
};

// ── Slice ─────────────────────────────────────────────────────────────────────

const zonesSlice = createSlice({
  name: 'zones',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchZones.pending, state => { state.status = 'loading'; })
      .addCase(fetchZones.fulfilled, (state, { payload }) => {
        state.status = 'succeeded';
        state.items = payload;
      })
      .addCase(fetchZones.rejected, state => { state.status = 'failed'; })

      .addCase(addZone.pending, state => { state.saving = true; })
      .addCase(addZone.fulfilled, (state, { payload }) => {
        state.saving = false;
        state.items.push(payload);
      })
      .addCase(addZone.rejected, state => { state.saving = false; })

      .addCase(updateZone.pending, state => { state.saving = true; })
      .addCase(updateZone.fulfilled, (state, { payload }) => {
        state.saving = false;
        const i = state.items.findIndex(z => z.id === payload.id);
        if (i !== -1) state.items[i] = payload;
      })
      .addCase(updateZone.rejected, state => { state.saving = false; })

      .addCase(deleteZone.pending, (state, { meta }) => { state.deletingId = meta.arg; })
      .addCase(deleteZone.fulfilled, (state, { payload }) => {
        state.deletingId = null;
        state.items = state.items.filter(z => z.id !== payload);
      })
      .addCase(deleteZone.rejected, state => { state.deletingId = null; });
  },
});

export default zonesSlice.reducer;
