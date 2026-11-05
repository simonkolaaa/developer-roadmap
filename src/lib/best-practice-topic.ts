import type { MarkdownFileType } from './file';
import type { BestPracticeFrontmatter } from './best-practice';

function generateTopicUrl(filePath: string) {
  return filePath
    .replace('/src/data/best-practices/', '/')
    .replace('/content', '')
    .replace(/\/\d+-/g, '/')
    .replace(/\/index\.md$/, '')
    .replace(/\.md$/, '');
}

export interface BestPracticeTopicFileType {
  url: string;
  heading: string;
  file: MarkdownFileType;
  bestPractice: BestPracticeFrontmatter;
  bestPracticeId: string;
}

const contentFiles = import.meta.glob<MarkdownFileType>(
  '/src/data/best-practices/*/content/**/*.md',
  { eager: true }
);

const bestPracticeMetaFiles = import.meta.glob<MarkdownFileType<BestPracticeFrontmatter>>(
  '/src/data/best-practices/*/*.md',
  { eager: true }
);

export async function getAllBestPracticeTopicFiles(): Promise<
  Record<string, BestPracticeTopicFileType>
> {
  const mapping: Record<string, BestPracticeTopicFileType> = {};

  for (const filePath of Object.keys(contentFiles)) {
    const fileContent = contentFiles[filePath];
    const fileHeadings = fileContent.getHeadings();
    const firstHeading = fileHeadings[0];

    const [, bestPracticeId] =
      filePath.match(/^\/src\/data\/best-practices\/(.+?)\/content\/(.+)?$/) ||
      [];
    if (!bestPracticeId) continue;

    const topicUrl = generateTopicUrl(filePath);
    const metaKey = `/src/data/best-practices/${bestPracticeId}/${bestPracticeId}.md`;
    const currentBestPractice = bestPracticeMetaFiles[metaKey];

    mapping[topicUrl] = {
      url: topicUrl,
      heading: firstHeading?.text,
      file: fileContent,
      bestPractice: currentBestPractice?.frontmatter as BestPracticeFrontmatter,
      bestPracticeId,
    };
  }

  return mapping;
}
