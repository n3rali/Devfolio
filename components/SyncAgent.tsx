'use client';

import { useEffect } from 'react';
import { startSync } from '@/lib/syncClient';

/** Keeps this browser and the visitor's profile in step on every page. */
export default function SyncAgent() {
  useEffect(() => {
    startSync();
  }, []);
  return null;
}
