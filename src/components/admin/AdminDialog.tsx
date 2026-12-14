'use client';

import React from 'react';
import { AdminModal, type AdminModalProps } from './ui';

export default function AdminDialog({
  size = 'medium',
  ...props
}: Omit<AdminModalProps, 'size'> & { size?: 'sm' | 'medium' | 'md' | 'wide' | 'xl' }) {
  const mappedSize = size === 'medium' ? 'md' : size;
  return <AdminModal {...props} size={mappedSize} />;
}
