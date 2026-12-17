import React from 'react';

export function useBackgroundStyle(_kind: 'tools' | 'blog' | 'home' = 'tools') {
  const containerStyle: { className: string; style: React.CSSProperties } = {
    className: '',
    style: {},
  };
  return { containerStyle };
}
