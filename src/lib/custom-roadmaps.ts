import {
  CustomRoadmapPayloadSchema,
  type CustomRoadmapPayload,
  type RoadmapContentMap,
  type RoadmapTree,
} from './roadmap-schema';

export const CUSTOM_PREFIX = 'dev-roadmaps-custom:';

export function makeCustomId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function slugifyCustom(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'custom-roadmap'
  );
}

export function listCustomRoadmaps(): CustomRoadmapPayload[] {
  if (typeof window === 'undefined') return [];
  const items: CustomRoadmapPayload[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith(CUSTOM_PREFIX)) continue;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = CustomRoadmapPayloadSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        items.push(parsed.data);
      }
    } catch {
      // ignore corrupted entries
    }
  }
  return items.sort((a, b) =>
    (b.updatedAt || b.createdAt || '').localeCompare(
      a.updatedAt || a.createdAt || '',
    ),
  );
}

export function getCustomRoadmap(id: string): CustomRoadmapPayload | null {
  if (typeof window === 'undefined' || !id) return null;
  try {
    const raw = localStorage.getItem(`${CUSTOM_PREFIX}${id}`);
    if (!raw) return null;
    const parsed = CustomRoadmapPayloadSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveCustomRoadmap(
  payload: CustomRoadmapPayload,
): CustomRoadmapPayload {
  const now = new Date().toISOString();
  const normalized = CustomRoadmapPayloadSchema.parse({
    ...payload,
    createdAt: payload.createdAt || now,
    updatedAt: now,
  });
  if (typeof window !== 'undefined') {
    localStorage.setItem(
      `${CUSTOM_PREFIX}${normalized.id}`,
      JSON.stringify(normalized),
    );
    window.dispatchEvent(new CustomEvent('dev-roadmaps-custom-updated'));
  }
  return normalized;
}

export function deleteCustomRoadmap(id: string): void {
  if (typeof window === 'undefined' || !id) return;
  localStorage.removeItem(`${CUSTOM_PREFIX}${id}`);
  window.dispatchEvent(new CustomEvent('dev-roadmaps-custom-updated'));
}

export function createBlankCustomRoadmap(
  titleIt = 'Nuova Roadmap Personalizzata',
  titleEn = 'New Custom Roadmap',
  fixedId?: string,
): CustomRoadmapPayload {
  const id = fixedId || makeCustomId();
  const firstSecId = 'fondamenta';
  const firstTopicId = 'introduzione';

  const tree: RoadmapTree = {
    sections: [
      {
        id: firstSecId,
        title: { it: '1. Fondamenta', en: '1. Foundations' },
        topics: [
          {
            id: firstTopicId,
            title: { it: 'Concetti Iniziali', en: 'Core Concepts' },
            children: [],
          },
        ],
      },
    ],
  };

  const content: RoadmapContentMap = {
    [firstTopicId]: {
      it: {
        body: 'Modifica questa descrizione o aggiungi nuovi nodi dall’editor.',
      },
      en: {
        body: 'Edit this description or add new nodes from the editor.',
      },
      links: [],
    },
  };

  return {
    id,
    slug: slugifyCustom(titleIt),
    frontmatter: {
      title: { it: titleIt, en: titleEn },
      brief: {
        it: 'Percorso personalizzato creato in Dev.Roadmaps Studio.',
        en: 'Custom path crafted in Dev.Roadmaps Studio.',
      },
      description: {
        it: 'Mappa di apprendimento personalizzata e modificabile.',
        en: 'Editable custom learning roadmap.',
      },
      group: 'Percorsi Personali',
      otherGroups: [],
      type: 'skill',
      order: 999,
      source: 'custom',
      isNew: true,
      related: [],
      faqs: [],
    },
    tree,
    content,
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const pad = '='.repeat((4 - (b64url.length % 4)) % 4);
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function encodeSharePayload(
  payload: CustomRoadmapPayload,
): Promise<string> {
  const json = JSON.stringify(payload);
  const rawBytes = new TextEncoder().encode(json);

  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('gzip');
      const writer = cs.writable.getWriter();
      await writer.write(rawBytes);
      await writer.close();
      const compressed = new Uint8Array(
        await new Response(cs.readable).arrayBuffer(),
      );
      return `gz.${bytesToBase64Url(compressed)}`;
    } catch {
      // fall through to plain base64url
    }
  }

  return `raw.${bytesToBase64Url(rawBytes)}`;
}

export async function decodeSharePayload(
  encoded: string,
): Promise<CustomRoadmapPayload | null> {
  if (!encoded) return null;
  try {
    let json = '';
    if (encoded.startsWith('gz.') && typeof DecompressionStream !== 'undefined') {
      const bytes = base64UrlToBytes(encoded.slice(3));
      const ds = new DecompressionStream('gzip');
      const writer = ds.writable.getWriter();
      await writer.write(bytes);
      await writer.close();
      const decompressed = await new Response(ds.readable).arrayBuffer();
      json = new TextDecoder().decode(decompressed);
    } else if (encoded.startsWith('raw.')) {
      const bytes = base64UrlToBytes(encoded.slice(4));
      json = new TextDecoder().decode(bytes);
    } else {
      const bytes = base64UrlToBytes(encoded);
      json = new TextDecoder().decode(bytes);
    }
    const parsed = CustomRoadmapPayloadSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function exportRoadmapAsJson(payload: CustomRoadmapPayload): string {
  return JSON.stringify(payload, null, 2);
}

export function parseImportedRoadmapJson(raw: string): CustomRoadmapPayload {
  const json = JSON.parse(raw);
  const parsed = CustomRoadmapPayloadSchema.parse(json);
  return {
    ...parsed,
    id: makeCustomId(),
  };
}
