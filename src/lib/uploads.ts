import { useSyncExternalStore } from 'react';
import type { MediaItem } from '../pages/manage/MediaPicker';
import { ApiError, apiUpload, UploadProgress } from './api';

/**
 * Media uploads run here, outside any page, so they carry on while staff move around the site.
 * Files are sent one after another. UploadTray.tsx shows them on every management page.
 */
export interface UploadJob {
  id: number;
  file: File;
  alt: string;
  folder: string;
  status: 'waiting' | 'sending' | 'done' | 'error';
  progress: UploadProgress | null;
  error?: unknown;
  result?: MediaItem;
}
interface Uploads {
  jobs: UploadJob[];
  /** How many have finished since the page was opened; changes tell the media library to refresh. */
  completed: number;
}

let state: Uploads = { jobs: [], completed: 0 };
let nextId = 1;
let current: { id: number; abort: AbortController } | null = null;
const listeners = new Set<() => void>();

/** Closing or refreshing the tab would stop the upload, so the browser asks first. */
const warn = (e: BeforeUnloadEvent) => e.preventDefault();
export const uploadsRunning = () => state.jobs.some((j) => j.status === 'waiting' || j.status === 'sending');

function set(next: Partial<Uploads>) {
  state = { ...state, ...next };
  window.removeEventListener('beforeunload', warn);
  if (uploadsRunning()) window.addEventListener('beforeunload', warn);
  listeners.forEach((l) => l());
}
const patch = (id: number, change: Partial<UploadJob>) => set({ jobs: state.jobs.map((j) => (j.id === id ? { ...j, ...change } : j)) });

async function sendNext() {
  if (current) return;
  const job = state.jobs.find((j) => j.status === 'waiting');
  if (!job) return;
  const run = { id: job.id, abort: new AbortController() };
  current = run;
  patch(job.id, { status: 'sending', progress: null, error: undefined });
  const form = new FormData();
  form.append('file', job.file);
  form.append('alt', job.alt);
  form.append('folder', job.folder);
  try {
    const result = await apiUpload<MediaItem>('/manage/media', form, (progress) => { if (!run.abort.signal.aborted) patch(job.id, { progress }); }, run.abort.signal);
    patch(job.id, { status: 'done', result });
    set({ completed: state.completed + 1 });
    window.setTimeout(() => removeUpload(job.id), 8000);
  } catch (error) {
    // A cancelled upload is already off the list, so this changes nothing for it.
    patch(job.id, { status: 'error', error: error instanceof ApiError ? error : undefined });
  } finally {
    current = null;
    void sendNext();
  }
}

/** Adds a file to the queue and returns its id. */
export function addUpload(file: File, alt: string, folder: string): number {
  const id = nextId++;
  set({ jobs: [...state.jobs, { id, file, alt, folder, status: 'waiting', progress: null }] });
  void sendNext();
  return id;
}

export function retryUpload(id: number) {
  patch(id, { status: 'waiting', progress: null });
  void sendNext();
}

/** Takes a file off the list, stopping it if it is being sent. */
export function removeUpload(id: number) {
  set({ jobs: state.jobs.filter((j) => j.id !== id) });
  if (current?.id === id) current.abort.abort();
}

/** On sign-out: stop everything and forget the files. */
export function clearUploads() {
  set({ jobs: [] });
  current?.abort.abort();
}

export function useUploads(): Uploads {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
}
