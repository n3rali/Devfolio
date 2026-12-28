'use client';

import { useSyncExternalStore } from 'react';
import { allTasks, getTask, subscribeTasks } from './tasks';

const none = {};
export const useTasks = () => useSyncExternalStore(subscribeTasks, allTasks, () => none as ReturnType<typeof allTasks>);

/** State of one background task; it stays correct after leaving the page and coming back. */
export function useTask(key: string) {
  useTasks();
  return getTask(key);
}
