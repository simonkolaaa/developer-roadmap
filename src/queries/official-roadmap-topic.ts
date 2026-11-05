export const allowedOfficialRoadmapTopicResourceType = [
  'roadmap',
  'official',
  'opensource',
  'article',
  'course',
  'podcast',
  'video',
  'book',
  'feed',
] as const;
export type AllowedOfficialRoadmapTopicResourceType =
  (typeof allowedOfficialRoadmapTopicResourceType)[number];

export type OfficialRoadmapTopicResource = {
  _id: string;
  type: AllowedOfficialRoadmapTopicResourceType;
  title: string;
  url: string;
};

export interface OfficialRoadmapTopicContentDocument {
  _id: string;
  roadmapSlug: string;
  nodeId: string;
  description: string;
  resources: OfficialRoadmapTopicResource[];
  createdAt: Date;
  updatedAt: Date;
}

type GetOfficialRoadmapTopicOptions = {
  roadmapSlug: string;
  nodeId: string;
};

export type SyncToDatabaseTopicContent = Omit<
  OfficialRoadmapTopicContentDocument,
  'createdAt' | 'updatedAt' | '_id' | 'resources'
> & {
  resources: Omit<OfficialRoadmapTopicResource, '_id'>[];
};

// Use eager: true so Vite bundles all raw topic markdowns into a single module
// instead of 3,500+ individual chunk files (which causes EMFILE in @vercel/nft).
const topicMarkdownMap = import.meta.glob<string>(
  '/src/data/roadmaps/*/content/*.md',
  { eager: true, query: '?raw', import: 'default' }
);

const SLUG_ALIASES: Record<string, string> = {
  go: 'golang',
  cybersecurity: 'cyber-security',
};

export async function getOfficialRoadmapTopic(
  options: GetOfficialRoadmapTopicOptions
): Promise<OfficialRoadmapTopicContentDocument | null> {
  const { roadmapSlug, nodeId } = options;
  if (!roadmapSlug || !nodeId) return null;

  const cleanNodeId = nodeId.includes('@') ? nodeId.split('@').pop()! : nodeId;
  const candidateSlugs = [
    roadmapSlug,
    SLUG_ALIASES[roadmapSlug],
    roadmapSlug.replace(/-beginner$/, ''),
  ].filter(Boolean);

  try {
    for (const slug of candidateSlugs) {
      const prefix = `/src/data/roadmaps/${slug}/content/`;
      const matchingKey = Object.keys(topicMarkdownMap).find(
        (k) =>
          k.startsWith(prefix) &&
          (k.endsWith(`@${cleanNodeId}.md`) ||
            k.endsWith(`/${cleanNodeId}.md`) ||
            k.toLowerCase().includes(`${cleanNodeId.toLowerCase()}.md`))
      );

      if (matchingKey && topicMarkdownMap[matchingKey]) {
        const rawMarkdown = topicMarkdownMap[matchingKey];
        return {
          _id: `${slug}-${cleanNodeId}`,
          roadmapSlug: slug,
          nodeId: cleanNodeId,
          description: rawMarkdown,
          resources: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      }
    }

    return null;
  } catch (error) {
    console.error('Error loading local roadmap topic:', error);
    return null;
  }
}

export function prepareOfficialRoadmapTopicContent(
  topic: OfficialRoadmapTopicContentDocument
) {
  const { description, resources = [] } = topic;

  let content = description;
  if (resources.length > 0) {
    content += `\n\nVisit the following resources to learn more:\n\n${resources.map((resource) => `- [@${resource.type}@${resource.title}](${resource.url})`).join('\n')}`;
  }

  return content;
}
