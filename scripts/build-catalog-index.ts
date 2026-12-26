import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import {
  RoadmapFrontmatterV2Schema,
  RoadmapTreeSchema,
} from '../src/lib/roadmap-schema';

function buildSummaries(baseDir: string) {
  const results = [];
  if (!fs.existsSync(baseDir)) return results;

  for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const slug = entry.name;
    const mdPath = path.join(baseDir, slug, `${slug}.md`);
    const treePath = path.join(baseDir, slug, `${slug}.json`);
    if (!fs.existsSync(mdPath) || !fs.existsSync(treePath)) continue;

    const parsedMd = matter(fs.readFileSync(mdPath, 'utf8'));
    const fm = RoadmapFrontmatterV2Schema.parse(parsedMd.data);
    const tree = RoadmapTreeSchema.parse(
      JSON.parse(fs.readFileSync(treePath, 'utf8')),
    );
    const topicCount = tree.sections.reduce(
      (acc, sec) => acc + sec.topics.length,
      0,
    );
    results.push({ slug, frontmatter: fm, topicCount });
  }

  return results.sort(
    (a, b) =>
      a.frontmatter.order - b.frontmatter.order ||
      a.slug.localeCompare(b.slug),
  );
}

const root = process.cwd();
const roadmaps = buildSummaries(path.join(root, 'src/data/roadmaps'));
const bestPractices = buildSummaries(
  path.join(root, 'src/data/best-practices'),
);

const outPath = path.join(root, 'src/data/catalog-index.json');
fs.writeFileSync(
  outPath,
  JSON.stringify({ roadmaps, bestPractices }, null, 2) + '\n',
  'utf8',
);

console.log(
  `[build-catalog-index] Wrote ${outPath} (${roadmaps.length} roadmaps, ${bestPractices.length} best practices)`,
);
