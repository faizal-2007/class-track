'use client';

import React from 'react';
import StudentManagerView from '@/components/StudentManagerView';

export default function AdminStudentsPage() {
  return <StudentManagerView portalRole="admin" />;
}
