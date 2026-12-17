'use client';

import { useCallback, useState } from 'react';
import type { NotificationState, NotificationType } from '../types';

/** 顶部通知：3 秒后自动消失 */
export function useNotification() {
  const [notification, setNotification] = useState<NotificationState | null>(null);

  const showNotification = useCallback((message: string, type: NotificationType = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  }, []);

  return { notification, showNotification };
}
