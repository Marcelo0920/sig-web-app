import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux';
import authReducer, { logout } from './slices/auth-slice';
import eventsReducer from './slices/events-slice';
import kidsReducer from './slices/kids-slice';
import zonesReducer from './slices/zones-slice';

const appReducer = combineReducers({
  auth: authReducer,
  events: eventsReducer,
  kids: kidsReducer,
  zones: zonesReducer,
});

// Logging out resets the whole store so another account never sees stale data
const rootReducer: typeof appReducer = (state, action) => {
  if (logout.match(action)) state = undefined;
  return appReducer(state, action);
};

export const store = configureStore({ reducer: rootReducer });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
