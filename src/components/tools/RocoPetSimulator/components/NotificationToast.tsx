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
    /* 通知 - 位置下移防止被导航栏遮挡，保留语义色（成功绿/错误红） */
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      role="status"
      aria-live="polite"
      className={`fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-xl px-5 py-3 shadow-xl ring-1 backdrop-blur-md ${
        isSuccess
          ? 'bg-green-500/95 text-white ring-green-400/30'
          : 'bg-red-500/95 text-white ring-red-400/30'
      }`}
    >
      {isSuccess
        ? <CheckCircle2 className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
        : <CircleAlert className="h-5 w-5 flex-shrink-0" aria-hidden="true" />}
      <span>{notification.message}</span>
    </motion.div>
  );
}
