import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const KEEP_ROADMAPS = new Set([
  // 12 Personal
  'fondamenti-programmazione',
  'programmazione-oggetti',
  'python',
  'javascript',
  'java',
  'go',
  'rust',
  'backend-nodejs',
  'frontend-avanzato',
  'sviluppo-web-database',
  'cybersecurity',
  'maturita',
  // 12 Core (non-duplicate)
  'frontend',
  'backend',
  'full-stack',
  'ai-engineer',
  'system-design',
  'api-design',
  'sql',
  'devops',
  'linux',
  'git-github',
  'typescript',
  'software-architect',
]);

const PERSONAL_SLUGS = new Set([
  'fondamenti-programmazione',
  'programmazione-oggetti',
  'python',
  'javascript',
  'java',
  'go',
  'rust',
  'backend-nodejs',
  'frontend-avanzato',
  'sviluppo-web-database',
  'cybersecurity',
  'maturita',
]);

const VIDEO_MAP_RULES: Array<{
  videoSlug: string;
  title: string;
  targetRoadmaps: string[];
  topicRegex: RegExp;
}> = [
  { videoSlug: 'acid-explained', title: 'ACID Explained', targetRoadmaps: ['sql', 'sviluppo-web-database', 'maturita', 'backend'], topicRegex: /acid|transaz/i },
  { videoSlug: 'all-about-http-caching', title: 'All about HTTP Caching', targetRoadmaps: ['backend', 'api-design', 'frontend', 'system-design'], topicRegex: /cach/i },
  { videoSlug: 'big-o-notation', title: 'Big O Notation', targetRoadmaps: ['fondamenti-programmazione', 'python', 'java'], topicRegex: /big\s*o|complessit|asymptotic/i },
  { videoSlug: 'what-are-data-structures', title: 'What are Data Structures?', targetRoadmaps: ['fondamenti-programmazione', 'python', 'java'], topicRegex: /strutture dati|data structure/i },
  { videoSlug: 'async-javascript', title: 'Asynchronous JavaScript', targetRoadmaps: ['javascript', 'typescript', 'frontend', 'backend-nodejs'], topicRegex: /async|event loop|promise/i },
  { videoSlug: 'promises-in-javascript', title: 'All about Promises in JavaScript', targetRoadmaps: ['javascript', 'typescript', 'frontend'], topicRegex: /promise|async/i },
  { videoSlug: 'javascript-fetch-api', title: 'JavaScript Fetch API', targetRoadmaps: ['javascript', 'frontend'], topicRegex: /fetch|http|api/i },
  { videoSlug: 'what-is-dom-shadow-dom-virtual-dom', title: 'DOM, Shadow DOM, Virtual DOM', targetRoadmaps: ['frontend', 'javascript', 'frontend-avanzato'], topicRegex: /\bdom\b|virtual dom|render/i },
  { videoSlug: 'basic-authentication', title: 'Basic Authentication', targetRoadmaps: ['backend', 'api-design', 'cybersecurity', 'sviluppo-web-database'], topicRegex: /auth|sicurezza|security/i },
  { videoSlug: 'session-based-authentication', title: 'Session Based Authentication', targetRoadmaps: ['backend', 'cybersecurity', 'sviluppo-web-database', 'maturita'], topicRegex: /session|cookie|auth/i },
  { videoSlug: 'osi-model', title: 'OSI Model Explained', targetRoadmaps: ['maturita', 'cybersecurity', 'linux', 'devops'], topicRegex: /osi|tcp|network|rete/i },
  { videoSlug: 'tcp-ip-model', title: 'TCP/IP Model Explained', targetRoadmaps: ['maturita', 'cybersecurity', 'linux', 'backend'], topicRegex: /tcp|network|rete/i },
  { videoSlug: 'ssh-ssl-tls', title: 'SSH vs TLS vs SSL', targetRoadmaps: ['cybersecurity', 'linux', 'devops', 'maturita'], topicRegex: /tls|ssl|https|ssh|crittograf/i },
  { videoSlug: 'load-balancers-101', title: 'Load Balancers 101', targetRoadmaps: ['system-design', 'backend', 'devops', 'software-architect'], topicRegex: /load balanc|scalab/i },
  { videoSlug: 'what-is-cap-theorem', title: 'What is CAP Theorem?', targetRoadmaps: ['system-design', 'software-architect', 'sviluppo-web-database'], topicRegex: /cap theorem|distributed|distribu/i },
  { videoSlug: 'system-design-101', title: 'System Design 101', targetRoadmaps: ['system-design', 'software-architect', 'full-stack'], topicRegex: /system design|architett|architect/i },
  { videoSlug: 'content-delivery-networks', title: 'Content Delivery Networks (CDN)', targetRoadmaps: ['system-design', 'frontend', 'devops'], topicRegex: /cdn|content delivery|caching/i },
  { videoSlug: 'dns-explained', title: 'DNS Explained', targetRoadmaps: ['frontend', 'backend', 'devops', 'linux'], topicRegex: /\bdns\b|domain|internet/i },
  { videoSlug: 'how-to-use-github-actions', title: 'Automate with GitHub Actions', targetRoadmaps: ['git-github', 'devops'], topicRegex: /github action|ci\/cd|workflow|automat/i },
  { videoSlug: 'practical-intro-to-react', title: 'Practical Introduction to React', targetRoadmaps: ['frontend', 'javascript', 'frontend-avanzato'], topicRegex: /react/i },
];

const root = process.cwd();
const roadmapsDir = path.join(root, 'src/data/roadmaps');
const videosDir = path.join(root, 'src/data/videos');
const projectsDir = path.join(root, 'src/data/projects');

// 1. Read YouTube URLs from videos
const videoUrls = new Map<string, string>();
if (fs.existsSync(videosDir)) {
  for (const f of fs.readdirSync(videosDir).filter((x) => x.endsWith('.md'))) {
    const raw = fs.readFileSync(path.join(videosDir, f), 'utf8');
    const yt = raw.match(/https:\/\/www\.youtube\.com\/embed\/([A-Za-z0-9_-]+)/);
    if (yt) {
      videoUrls.set(f.replace(/\.md$/, ''), `https://www.youtube.com/watch?v=${yt[1]}`);
    }
  }
}

// 2. Attach top video links to matching nodes inside the 24 kept roadmaps
let attachedVideos = 0;
for (const rule of VIDEO_MAP_RULES) {
  const url = videoUrls.get(rule.videoSlug);
  if (!url) continue;
  for (const slug of rule.targetRoadmaps) {
    if (!KEEP_ROADMAPS.has(slug)) continue;
    const treePath = path.join(roadmapsDir, slug, `${slug}.json`);
    const contentPath = path.join(roadmapsDir, slug, 'content.json');
    if (!fs.existsSync(treePath) || !fs.existsSync(contentPath)) continue;
    const tree = JSON.parse(fs.readFileSync(treePath, 'utf8'));
    const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));

    let matchedTopicId: string | null = null;
    for (const sec of tree.sections) {
      for (const top of sec.topics) {
        const hay = `${top.title.it} ${top.title.en} ${top.id}`;
        if (rule.topicRegex.test(hay)) {
          matchedTopicId = top.id;
          break;
        }
      }
      if (matchedTopicId) break;
    }

    if (matchedTopicId && content[matchedTopicId]) {
      const links = Array.isArray(content[matchedTopicId].links)
        ? content[matchedTopicId].links
        : [];
      if (!links.some((l: any) => l.url === url)) {
        links.push({ title: rule.title, url, kind: 'video' });
        content[matchedTopicId].links = links;
        fs.writeFileSync(contentPath, JSON.stringify(content, null, 2) + '\n', 'utf8');
        attachedVideos++;
      }
    }
  }
}

// 3. Clean duplicate intro sections & standalone Mappa Concettuale / Mindmap nodes
let removedNoise = 0;
let preservedDiagrams = 0;
for (const slug of PERSONAL_SLUGS) {
  const treePath = path.join(roadmapsDir, slug, `${slug}.json`);
  const contentPath = path.join(roadmapsDir, slug, 'content.json');
  if (!fs.existsSync(treePath) || !fs.existsSync(contentPath)) continue;
  const tree = JSON.parse(fs.readFileSync(treePath, 'utf8'));
  const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));

  // Merge consecutive Introduzione al Corso + Introduzione in fondamenti-programmazione
  if (slug === 'fondamenti-programmazione' && tree.sections.length >= 2) {
    const s0 = tree.sections[0];
    const s1 = tree.sections[1];
    if (/introduzione/i.test(s0.title.it) && /introduzione/i.test(s1.title.it)) {
      s0.title = { it: 'Introduzione e Fondamenti', en: 'Introduction & Fundamentals' };
      s0.topics = [...s0.topics, ...s1.topics];
      tree.sections.splice(1, 1);
    }
  }

  const nextSections = [];
  for (const sec of tree.sections) {
    const keptTopics = [];
    const orphanDiagrams: string[] = [];

    for (const top of sec.topics) {
      const isNoise =
        /^mappa\s+concettuale\b/i.test(top.title.it.trim()) ||
        /\bmindmap$/i.test(top.title.it.trim());
      if (isNoise) {
        const diag = content[top.id]?.diagram;
        if (diag) orphanDiagrams.push(diag);
        delete content[top.id];
        removedNoise++;
        continue;
      }
      keptTopics.push(top);
    }

    if (keptTopics.length > 0) {
      if (orphanDiagrams.length > 0) {
        const firstId = keptTopics[0].id;
        if (content[firstId] && !content[firstId].diagram) {
          content[firstId].diagram = orphanDiagrams[0];
          preservedDiagrams++;
        }
      }
      nextSections.push({ ...sec, topics: keptTopics });
    }
  }

  fs.writeFileSync(
    treePath,
    JSON.stringify({ sections: nextSections }, null, 2) + '\n',
    'utf8',
  );
  fs.writeFileSync(contentPath, JSON.stringify(content, null, 2) + '\n', 'utf8');
}

// 4. Prune roadmap directories down to the 24 kept slugs
let removedRoadmaps = 0;
for (const entry of fs.readdirSync(roadmapsDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  if (!KEEP_ROADMAPS.has(entry.name)) {
    fs.rmSync(path.join(roadmapsDir, entry.name), { recursive: true, force: true });
    removedRoadmaps++;
  }
}

// 5. Prune projects not linked to any of the 24 kept roadmaps
let removedProjects = 0;
let keptProjects = 0;
if (fs.existsSync(projectsDir)) {
  for (const f of fs.readdirSync(projectsDir).filter((x) => x.endsWith('.md'))) {
    const full = path.join(projectsDir, f);
    const parsed = matter(fs.readFileSync(full, 'utf8'));
    const ids: string[] = Array.isArray(parsed.data?.roadmapIds)
      ? parsed.data.roadmapIds.map(String)
      : [];
    const matching = ids.filter((id) => KEEP_ROADMAPS.has(id));
    if (matching.length === 0) {
      fs.unlinkSync(full);
      removedProjects++;
    } else {
      keptProjects++;
    }
  }
}

// 6. Keep scripts/catalog.ts aligned with the 24 kept slugs (note: check if formatted as array)
const catalogPath = path.join(root, 'scripts/catalog.ts');
if (fs.existsSync(catalogPath)) {
  const catalogRaw = fs.readFileSync(catalogPath, 'utf8');
  // Print reminder count if untouched; we don't risk breaking TS syntax with blind regex
  console.log(`Catalog entries check: keeping ${KEEP_ROADMAPS.size} slugs (scripts/catalog.ts length=${catalogRaw.length})`);
}

console.log(
  JSON.stringify(
    {
      keptRoadmaps: KEEP_ROADMAPS.size,
      removedRoadmaps,
      attachedVideos,
      removedNoise,
      preservedDiagrams,
      keptProjects,
      removedProjects,
    },
    null,
    2,
  ),
);
