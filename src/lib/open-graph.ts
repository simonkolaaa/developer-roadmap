type RoadmapOpenGraphQuery = {
  group: 'roadmap' | 'guide' | 'best-practice';
  resourceId: string;
};

export function getOpenGraphImageUrl(
  params: RoadmapOpenGraphQuery,
  query?: Record<string, string>,
) {
  if (params.group === 'roadmap' || params.group === 'best-practice') {
    return `/roadmaps/${params.resourceId}.png`;
  }
  return `/img/og-img.png`;
}

export async function getDefaultOpenGraphImageBuffer() {
  const defaultImageUrl = `${import.meta.env.DEV ? 'http://localhost:3000' : 'https://developer-roadmap-simonkolaa.vercel.app'}/img/og-img.png`;
  return fetch(defaultImageUrl).then((response) => response.arrayBuffer());
}

export async function getResourceOpenGraph(
  type: 'roadmap' | 'guide' | 'best-practice',
  resourceId: string,
  query?: Record<string, string>,
) {
  const apiUrl = import.meta.env.PUBLIC_API_URL;
  if (!apiUrl || apiUrl === 'undefined') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <rect width="1200" height="630" fill="#05050A"/>
      <text x="80" y="300" fill="#F8FAFC" font-family="sans-serif" font-size="64" font-weight="bold">SIMON KOLA // NEXUS</text>
      <text x="80" y="380" fill="#A78BFA" font-family="monospace" font-size="36">${resourceId.toUpperCase()} ROADMAP</text>
    </svg>`;
  }

  const url = new URL(`${apiUrl}/v1-open-graph`);
  url.searchParams.set('type', type);
  url.searchParams.set('resourceId', resourceId);
  url.searchParams.set('variant', 'image');
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
  }

  const response = await fetch(url.toString());

  return response.text();
}
