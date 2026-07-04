import { useEffect } from 'react';
import { IoAlertCircle, IoLogInOutline, IoLogOutOutline } from 'react-icons/io5';
import { BrandColors } from '@/constants/theme';
import { useAppDispatch, useAppSelector } from '@/store';
import { toastDismissed } from '@/store/slices/events-slice';
import type { AppEvent } from '@/types';

const TOAST_MS = 6000;

const TOAST_META: Record<AppEvent['type'], { cls: string; Icon: typeof IoAlertCircle; color: string }> = {
  zone_enter: { cls: 'enter', Icon: IoLogInOutline, color: BrandColors.success },
  zone_exit: { cls: 'exit', Icon: IoLogOutOutline, color: BrandColors.warning },
  panic: { cls: 'panic', Icon: IoAlertCircle, color: BrandColors.danger },
};

function Toast({ event }: { event: AppEvent }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const t = setTimeout(() => dispatch(toastDismissed(event.id)), TOAST_MS);
    return () => clearTimeout(t);
  }, [dispatch, event.id]);

  const { cls, Icon, color } = TOAST_META[event.type];

  return (
    <div className={`toast ${cls}`} onClick={() => dispatch(toastDismissed(event.id))}>
      <Icon size={17} color={color} />
      <span>{event.message}</span>
    </div>
  );
}

/** In-app notifications for socket events (the web app has no push). */
export default function ToastStack() {
  const toasts = useAppSelector(s => s.events.toasts);
  if (toasts.length === 0) return null;
  return (
    <div className="toast-stack">
      {toasts.map(ev => (
        <Toast key={ev.id} event={ev} />
      ))}
    </div>
  );
}
