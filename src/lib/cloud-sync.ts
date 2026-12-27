import {
  CUSTOM_PREFIX,
  listCustomRoadmaps,
} from './custom-roadmaps';
import {
  CustomRoadmapPayloadSchema,
  type CustomRoadmapPayload,
} from './roadmap-schema';
import { getSupabaseClient } from './supabase';

export type ProgressStatus = 'done' | 'learning' | 'skip';
export type ProgressMap = Record<string, Record<string, ProgressStatus>>;

export interface DevRoadmapsCloudState {
  progress: ProgressMap;
  bookmarks: string[];
  custom_maps: CustomRoadmapPayload[];
}

export const PROGRESS_PREFIX = 'dev-roadmaps-progress:';

const STATUS_RANK: Record<ProgressStatus, number> = {
  skip: 1,
  learning: 2,
  done: 3,
};

function isValidStatus(v: unknown): v is ProgressStatus {
  return v === 'done' || v === 'learning' || v === 'skip';
}

function normalizeProgress(raw: unknown): ProgressMap {
  const out: ProgressMap = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [slug, map] of Object.entries(raw as Record<string, unknown>)) {
    if (!slug || !map || typeof map !== 'object') continue;
    const cleanMap: Record<string, ProgressStatus> = {};
    for (const [nodeId, status] of Object.entries(map as Record<string, unknown>)) {
      if (nodeId && isValidStatus(status)) {
        cleanMap[nodeId] = status;
      }
    }
    if (Object.keys(cleanMap).length > 0) {
      out[slug] = cleanMap;
    }
  }
  return out;
}

function normalizeBookmarks(raw: unknown): string[] {
  const set = new Set<string>();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && item.trim()) {
        set.add(item.trim());
      }
    }
  } else if (raw && typeof raw === 'object') {
    for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
      if (val && key.trim()) set.add(key.trim());
    }
  }
  return Array.from(set).sort();
}

function normalizeCustomMaps(raw: unknown): CustomRoadmapPayload[] {
  if (!Array.isArray(raw)) return [];
  const valid: CustomRoadmapPayload[] = [];
  for (const entry of raw) {
    const parsed = CustomRoadmapPayloadSchema.safeParse(entry);
    if (parsed.success) {
      valid.push(parsed.data);
    }
  }
  return valid;
}

/**
 * Non-destructive merge between local browser state and Supabase cloud state.
 * - Progress: merges per roadmap & node, preserving higher mastery (done > learning > skip)
 * - Bookmarks: sorted deduplicated union
 * - Custom maps: union by id, keeping the most recently updated entry when ids match
 */
export function mergeCloudAndLocalState(
  local: DevRoadmapsCloudState,
  remote: Partial<DevRoadmapsCloudState> | null | undefined,
): DevRoadmapsCloudState {
  const remoteProgress = normalizeProgress(remote?.progress);
  const localProgress = normalizeProgress(local.progress);
  const mergedProgress: ProgressMap = {};

  const allSlugs = new Set([
    ...Object.keys(localProgress),
    ...Object.keys(remoteProgress),
  ]);

  for (const slug of allSlugs) {
    const lMap = localProgress[slug] || {};
    const rMap = remoteProgress[slug] || {};
    const mergedSlug: Record<string, ProgressStatus> = { ...rMap };

    for (const [nodeId, lStatus] of Object.entries(lMap)) {
      const rStatus = mergedSlug[nodeId];
      if (!rStatus || STATUS_RANK[lStatus] >= STATUS_RANK[rStatus]) {
        mergedSlug[nodeId] = lStatus;
      }
    }

    if (Object.keys(mergedSlug).length > 0) {
      mergedProgress[slug] = mergedSlug;
    }
  }

  const mergedBookmarks = Array.from(
    new Set([
      ...normalizeBookmarks(local.bookmarks),
      ...normalizeBookmarks(remote?.bookmarks),
    ]),
  ).sort();

  const mapById = new Map<string, CustomRoadmapPayload>();
  for (const item of normalizeCustomMaps(remote?.custom_maps)) {
    mapById.set(item.id, item);
  }
  for (const item of normalizeCustomMaps(local.custom_maps)) {
    const existing = mapById.get(item.id);
    if (!existing) {
      mapById.set(item.id, item);
      continue;
    }
    const existingTs = existing.updatedAt || existing.createdAt || '';
    const localTs = item.updatedAt || item.createdAt || '';
    if (localTs >= existingTs) {
      mapById.set(item.id, item);
    }
  }

  const mergedCustomMaps = Array.from(mapById.values()).sort((a, b) =>
    (b.updatedAt || b.createdAt || '').localeCompare(
      a.updatedAt || a.createdAt || '',
    ),
  );

  return {
    progress: mergedProgress,
    bookmarks: mergedBookmarks,
    custom_maps: mergedCustomMaps,
  };
}

/**
 * Reads all progress, bookmarks, and custom maps from browser localStorage.
 */
export function readLocalCloudState(): DevRoadmapsCloudState {
  if (typeof window === 'undefined') {
    return { progress: {}, bookmarks: [], custom_maps: [] };
  }

  const progress: ProgressMap = {};
  const bookmarks: string[] = [];

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;

    if (key.startsWith(PROGRESS_PREFIX)) {
      const slug = key.slice(PROGRESS_PREFIX.length);
      try {
        const parsed = JSON.parse(localStorage.getItem(key) || '{}');
        if (parsed && typeof parsed === 'object') {
          const clean: Record<string, ProgressStatus> = {};
          for (const [nodeId, status] of Object.entries(parsed)) {
            if (isValidStatus(status)) clean[nodeId] = status;
          }
          if (Object.keys(clean).length > 0) {
            progress[slug] = clean;
          }
        }
      } catch {
        // ignore invalid json
      }
      continue;
    }

    if (key.endsWith('-favorite') && localStorage.getItem(key) === '1') {
      if (key.startsWith('roadmap-')) {
        const id = key.slice('roadmap-'.length, -'-favorite'.length);
        if (id) bookmarks.push(`roadmap:${id}`);
      } else if (key.startsWith('best-practice-')) {
        const id = key.slice('best-practice-'.length, -'-favorite'.length);
        if (id) bookmarks.push(`best-practice:${id}`);
      }
    }
  }

  return {
    progress,
    bookmarks: Array.from(new Set(bookmarks)).sort(),
    custom_maps: listCustomRoadmaps(),
  };
}

/**
 * Persists a merged state back to browser localStorage and notifies mounted UI islands.
 */
export function writeLocalCloudState(state: DevRoadmapsCloudState): void {
  if (typeof window === 'undefined') return;

  for (const [slug, nodeMap] of Object.entries(state.progress)) {
    try {
      localStorage.setItem(`${PROGRESS_PREFIX}${slug}`, JSON.stringify(nodeMap));
    } catch {
      // ignore quota errors
    }
  }

  for (const bm of state.bookmarks) {
    const sep = bm.indexOf(':');
    if (sep <= 0) continue;
    const type = bm.slice(0, sep);
    const id = bm.slice(sep + 1);
    if ((type === 'roadmap' || type === 'best-practice') && id) {
      try {
        localStorage.setItem(`${type}-${id}-favorite`, '1');
      } catch {
        // ignore
      }
    }
  }

  for (const custom of state.custom_maps) {
    try {
      localStorage.setItem(`${CUSTOM_PREFIX}${custom.id}`, JSON.stringify(custom));
    } catch {
      // ignore
    }
  }

  window.dispatchEvent(new CustomEvent('dev-roadmaps-progress-updated'));
  window.dispatchEvent(new CustomEvent('dev-roadmaps-custom-updated'));
  window.dispatchEvent(new CustomEvent('refresh-favorites'));
}

/**
 * Clears all Dev.Roadmaps local data (used on GDPR account deletion).
 */
export function clearAllLocalUserData(): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (
        k.startsWith(PROGRESS_PREFIX) ||
        k.startsWith(CUSTOM_PREFIX) ||
        k.endsWith('-favorite') ||
        k.startsWith('dev-roadmaps-tour:') ||
        k.startsWith('simonkola-roadmap-progress-') ||
        k.startsWith('sb-')
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    sessionStorage.clear();
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent('dev-roadmaps-progress-updated'));
  window.dispatchEvent(new CustomEvent('dev-roadmaps-custom-updated'));
  window.dispatchEvent(new CustomEvent('refresh-favorites'));
}

/**
 * Fetches cloud state from public.dev_roadmaps_state, merges non-destructively with localStorage,
 * updates localStorage, and upserts the merged state back to Supabase.
 */
export async function syncStateOnLogin(userId: string): Promise<{
  state: DevRoadmapsCloudState;
  error: string | null;
}> {
  const client = getSupabaseClient();
  const local = readLocalCloudState();

  if (!client || !userId) {
    return { state: local, error: null };
  }

  try {
    const { data, error: selectErr } = await client
      .from('dev_roadmaps_state')
      .select('progress, bookmarks, custom_maps')
      .eq('user_id', userId)
      .maybeSingle();

    if (selectErr) {
      return { state: local, error: selectErr.message };
    }

    const merged = mergeCloudAndLocalState(local, data || null);
    writeLocalCloudState(merged);

    const { error: upsertErr } = await client
      .from('dev_roadmaps_state')
      .upsert(
        {
          user_id: userId,
          progress: merged.progress,
          bookmarks: merged.bookmarks,
          custom_maps: merged.custom_maps,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );

    if (upsertErr) {
      return { state: merged, error: upsertErr.message };
    }

    return { state: merged, error: null };
  } catch (err: any) {
    return { state: local, error: err?.message || 'Sync error' };
  }
}

/**
 * Pushes current localStorage state (merged with latest cloud row if desired, or direct upsert)
 * to public.dev_roadmaps_state for the authenticated user.
 */
export async function pushLocalStateToCloud(userId: string): Promise<{
  ok: boolean;
  error: string | null;
}> {
  const client = getSupabaseClient();
  if (!client || !userId) {
    return { ok: false, error: 'Not authenticated' };
  }

  const snapshot = readLocalCloudState();
  try {
    const { error } = await client
      .from('dev_roadmaps_state')
      .upsert(
        {
          user_id: userId,
          progress: snapshot.progress,
          bookmarks: snapshot.bookmarks,
          custom_maps: snapshot.custom_maps,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );

    if (error) return { ok: false, error: error.message };
    return { ok: true, error: null };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Cloud save failed' };
  }
}

/**
 * GDPR self-service deletion: invokes Supabase RPC delete_my_account(),
 * signs out, and clears local storage data.
 */
export async function deleteAccountAndAllData(): Promise<{
  ok: boolean;
  error: string | null;
}> {
  const client = getSupabaseClient();
  if (!client) {
    clearAllLocalUserData();
    return { ok: true, error: null };
  }

  try {
    const { error: rpcError } = await client.rpc('delete_my_account');
    if (rpcError) {
      return { ok: false, error: rpcError.message };
    }
    try {
      await client.auth.signOut();
    } catch {
      // ignore signOut errors after account deletion
    }
    clearAllLocalUserData();
    return { ok: true, error: null };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Account deletion failed' };
  }
}
