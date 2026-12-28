import type { ErrorKey } from './requestAi';

type Notice = { href: string; ok: boolean; go: boolean };
type Task = { pending: boolean; error: ErrorKey | null; from: string; quiet: boolean; notice?: Notice };
export type Outcome = { error: ErrorKey } | { open: string } | undefined;

const IDLE: Task = { pending: false, error: null, from: '', quiet: true };
let tasks: Record<string, Task> = {};
const listeners = new Set<() => void>();

/** Address without the language, so a task survives switching it. */
export const sitePath = (pathname: string) => `/${pathname.split('/').slice(2).join('/')}`;
export const allTasks = () => tasks;
export const getTask = (key: string): Task => tasks[key] ?? IDLE;
export const subscribeTasks = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};

function set(key: string, task: Task) {
  tasks = { ...tasks, [key]: task };
  listeners.forEach((l) => l());
}

export const clearNotice = (key: string) => set(key, { ...getTask(key), notice: undefined });

/**
 * Runs a slow request outside React, so it neither blocks navigation (async transitions do) nor stops when its page closes.
 * Resolves to where the result lives; a quiet task never announces itself.
 */
export async function runTask(key: string, fn: () => Promise<Outcome>, quiet = false): Promise<void> {
  if (getTask(key).pending) return;
  const from = sitePath(window.location.pathname);
  set(key, { pending: true, error: null, from, quiet });
  const r = await fn().catch((): Outcome => ({ error: 'network' }));
  const error = r && 'error' in r ? r.error : null;
  const here = sitePath(window.location.pathname);
  const href = r && 'open' in r ? r.open : from;
  set(key, { pending: false, error, from, quiet, notice: r && !quiet && here !== href ? { href, ok: !error, go: !error && here === from } : undefined });
}
