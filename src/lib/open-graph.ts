type RoadmapOpenGraphQuery = {
  group: 'roadmap' | 'guide' | 'best-practice';
  resourceId: string;
};

export function getOpenGraphImageUrl(params: RoadmapOpenGraphQuery) {
  if (params.group === 'roadmap') {
    return `/og/roadmap/${params.resourceId}`;
  }
  if (params.group === 'best-practice') {
    return `/og/best-practice/${params.resourceId}`;
  }
  return `/og/roadmap/default`;
}

export async function getDefaultOpenGraphImageBuffer() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#090A14"/>
    <text x="80" y="290" fill="#F8FAFC" font-family="sans-serif" font-size="64" font-weight="bold">Dev.Roadmaps — Simon Kola</text>
    <text x="80" y="360" fill="#22D3EE" font-family="monospace" font-size="28">INTERACTIVE DEVELOPER ROADMAPS</text>
  </svg>`;
  return Buffer.from(svg, 'utf8');
}

export async function getResourceOpenGraph(
  type: 'roadmap' | 'guide' | 'best-practice',
  resourceId: string,
) {
  const safeId = resourceId.replace(/[<>&"']/g, '').toUpperCase();
  const safeType = type.replace(/[<>&"']/g, '').toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#8B5CF6" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#06B6D4" stop-opacity="0.18"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="#090A14"/>
    <rect width="1200" height="630" fill="url(#g)"/>
    <text x="80" y="210" fill="#22D3EE" font-family="monospace" font-size="24">DEV.ROADMAPS // ${safeType}</text>
    <text x="80" y="310" fill="#F8FAFC" font-family="sans-serif" font-size="68" font-weight="bold">${safeId}</text>
    <text x="80" y="390" fill="#A78BFA" font-family="monospace" font-size="28">SIMON KOLA // INTERACTIVE BLUEPRINT</text>
  </svg>`;
}
