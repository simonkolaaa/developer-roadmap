import { z } from 'zod';

export const LocalizedTextSchema = z.object({
  it: z.string().min(1),
  en: z.string().min(1),
});

export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export const RoadmapFaqSchema = z.object({
  q: LocalizedTextSchema,
  a: LocalizedTextSchema,
});

export type RoadmapFaq = z.infer<typeof RoadmapFaqSchema>;

export const RoadmapFrontmatterV2Schema = z.object({
  title: LocalizedTextSchema,
  brief: LocalizedTextSchema,
  description: LocalizedTextSchema,
  group: z.string().min(1),
  otherGroups: z.array(z.string()).optional().default([]),
  type: z.enum(['role', 'skill', 'best-practice']),
  order: z.number().default(100),
  source: z.enum(['personal', 'community', 'ai', 'custom']).default('community'),
  isNew: z.boolean().optional().default(false),
  related: z.array(z.string()).optional().default([]),
  faqs: z.array(RoadmapFaqSchema).optional().default([]),
});

export type RoadmapFrontmatterV2 = z.infer<typeof RoadmapFrontmatterV2Schema>;

export const RoadmapChildTopicSchema = z.object({
  id: z.string().min(1),
  title: LocalizedTextSchema,
  optional: z.boolean().optional(),
});

export type RoadmapChildTopic = z.infer<typeof RoadmapChildTopicSchema>;

export const RoadmapTopicSchema = z.object({
  id: z.string().min(1),
  title: LocalizedTextSchema,
  optional: z.boolean().optional(),
  priority: z.enum(['core', 'alternative', 'optional']).optional(),
  children: z.array(RoadmapChildTopicSchema).optional().default([]),
});

export type RoadmapTopic = z.infer<typeof RoadmapTopicSchema>;

export const RoadmapSectionSchema = z.object({
  id: z.string().min(1),
  title: LocalizedTextSchema,
  personalNote: LocalizedTextSchema.optional(),
  topics: z.array(RoadmapTopicSchema).min(1),
});

export type RoadmapSection = z.infer<typeof RoadmapSectionSchema>;

export const RoadmapTreeSchema = z.object({
  sections: z.array(RoadmapSectionSchema).min(1),
});

export type RoadmapTree = z.infer<typeof RoadmapTreeSchema>;

export const TopicLinkKindSchema = z.enum(['wiki', 'forum', 'doc', 'video']);
export type TopicLinkKind = z.infer<typeof TopicLinkKindSchema>;

export const TopicLinkSchema = z.object({
  title: z.string().min(1),
  url: z.string().url(),
  kind: TopicLinkKindSchema,
});

export type TopicLink = z.infer<typeof TopicLinkSchema>;

export const TopicContentEntrySchema = z.object({
  it: z.object({
    body: z.string().min(1),
  }),
  en: z.object({
    body: z.string().min(1),
  }),
  links: z.array(TopicLinkSchema).optional().default([]),
  diagram: z.string().optional(),
  notePath: z.string().optional(),
  personalTip: LocalizedTextSchema.optional(),
  untranslated: z.boolean().optional(),
});

export type TopicContentEntry = z.infer<typeof TopicContentEntrySchema>;

export const RoadmapContentMapSchema = z.record(
  z.string().min(1),
  TopicContentEntrySchema
);

export type RoadmapContentMap = z.infer<typeof RoadmapContentMapSchema>;

/**
 * Combined payload used by AI / custom roadmap generator & storage.
 */
export const CustomRoadmapPayloadSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  frontmatter: RoadmapFrontmatterV2Schema,
  tree: RoadmapTreeSchema,
  content: RoadmapContentMapSchema,
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type CustomRoadmapPayload = z.infer<typeof CustomRoadmapPayloadSchema>;

/**
 * Schema returned directly by Gemini / Ollama during roadmap generation.
 */
export const GeneratedRoadmapSchema = z.object({
  title: LocalizedTextSchema,
  brief: LocalizedTextSchema,
  description: LocalizedTextSchema,
  sections: z.array(RoadmapSectionSchema).min(3).max(10),
  content: RoadmapContentMapSchema,
  faqs: z.array(RoadmapFaqSchema).optional().default([]),
});

export type GeneratedRoadmap = z.infer<typeof GeneratedRoadmapSchema>;
