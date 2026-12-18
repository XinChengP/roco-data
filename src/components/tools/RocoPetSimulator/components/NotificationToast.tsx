'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, CircleAlert } from 'lucide-react';
import type { NotificationState } from '../types';

interface NotificationToastProps {
  notification: NotificationState;
}

export default function NotificationToast({ notification }: NotificationToastProps) {
  const isSuccess = notification.type === 'success';

  return (
    /* 通知 - 不透明纸面 + 发丝线 + 浮层投影（无玻璃模糊）；位置下移防止被导航栏遮挡，
       语义色（成功绿/错误红）只落在图标上 */
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      role="status"
      aria-live="polite"
      className="fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 shadow-[var(--shadow-pop)]"
    >
      {isSuccess
        ? <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-green-600 dark:text-green-400" aria-hidden="true" />
        : <CircleAlert className="h-4 w-4 flex-shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />}
      <span className="text-[13px] text-[var(--color-foreground)]">{notification.message}</span>
    </motion.div>
  );
}
