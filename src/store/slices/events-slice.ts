import { api } from '@/services/http';
import type { AppEvent } from '@/types';
import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';

export const fetchEvents = createAsyncThunk('events/fetchAll', () =>
  api<AppEvent[]>('/api/events'),
);

interface EventsState {
  items: AppEvent[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  unread: boolean;
  toasts: AppEvent[];
}

const initialState: EventsState = {
  items: [],
  status: 'idle',
  unread: false,
  toasts: [],
};

const eventsSlice = createSlice({
  name: 'events',
  initialState,
  reducers: {
    eventReceived: (state, { payload }: PayloadAction<AppEvent>) => {
      if (state.items.some(e => e.id === payload.id)) return;
      state.items.unshift(payload);
      if (state.items.length > 50) state.items.pop();
      state.unread = true;
      state.toasts.push(payload);
    },
    toastDismissed: (state, { payload }: PayloadAction<string>) => {
      state.toasts = state.toasts.filter(t => t.id !== payload);
    },
    markEventsSeen: state => {
      state.unread = false;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchEvents.pending, state => { state.status = 'loading'; })
      .addCase(fetchEvents.fulfilled, (state, { payload }) => {
        state.status = 'succeeded';
        state.items = payload;
      })
      .addCase(fetchEvents.rejected, state => { state.status = 'failed'; });
  },
});

export const { eventReceived, toastDismissed, markEventsSeen } = eventsSlice.actions;
export default eventsSlice.reducer;
