export interface ParsedNote {
  title: string;
  body: string;
  diagram?: string;
}

export interface ParsedMermaidGraph {
  subgraphs: Array<{
    title: string;
    nodeIds: string[];
  }>;
  nodes: Record<string, string>;
  edges: Array<{ from: string; to: string }>;
}

export function slugifyId(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'topic';
}

export function humanizeFilename(filename: string): string {
  return filename
    .replace(/\.md$/i, '')
    .replace(/^\d+[_-]/, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizePersonalTitle(raw: string): string {
  return raw
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/`/g, '')
    .trim()
    .replace(/^Lezione\s+\d+\s*[:\-–]\s*/i, '')
    .replace(/^Lesson\s+\d+\s*[:\-–]\s*/i, '')
    .replace(/^Esercizio\s+\d+\s*[:\-–]\s*/i, '')
    .replace(/^Exercise\s+\d+\s*[:\-–]\s*/i, '')
    .replace(/^Modulo\s+\d+\s*[:\-–]\s*/i, '')
    .replace(/^Module\s+\d+\s*[:\-–]\s*/i, '')
    .replace(/^Progetto\s+di\s+Natale\s*[:\-–]\s*/i, 'Progetto: ')
    .replace(/^Christmas\s+Project\s*[:\-–]\s*/i, 'Project: ')
    .replace(/\s*\(Classe\s+\d+\^?\)\s*/gi, ' ')
    .replace(/\s*\(Class\s+\d+\^?\)\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function shouldExcludeNote(
  relPath: string,
  title: string,
  body: string,
  hasDiagram: boolean,
): boolean {
  const filename = relPath.split('/').pop() || relPath;
  if (
    /piano[_-\s]*di[_-\s]*lavoro/i.test(filename) ||
    /scaletta[_-\s]*primo[_-\s]*giorno/i.test(filename) ||
    /mappa[_-\s]*(concettuale|generale)/i.test(filename) ||
    /mindmap/i.test(filename) ||
    /^readme\.md$/i.test(filename)
  ) {
    return true;
  }

  const normalized = normalizePersonalTitle(title);
  if (
    /^piano\s+di\s+lavoro\b/i.test(normalized) ||
    /scaletta\s+primo\s+giorno/i.test(normalized) ||
    /^mappa\s+concettuale\b/i.test(normalized) ||
    /\bmindmap$/i.test(normalized) ||
    /^(argomenti|indice|sommario|todo|bozza)$/i.test(normalized)
  ) {
    return true;
  }

  if (body.trim().length < 25 && !hasDiagram) {
    return true;
  }

  return false;
}

export function parseNoteMarkdown(raw: string, fallbackName: string): ParsedNote {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');

  let title = '';
  for (const line of lines) {
    const m = line.match(/^#{1,2}\s+(.+?)(?:\s*<!--.*-->)?\s*$/);
    if (m) {
      title = m[1].trim();
      break;
    }
  }
  if (!title) {
    title = humanizeFilename(fallbackName);
  }

  // Extract first mermaid block if present
  const mermaidMatch = raw.match(/```mermaid\s*\n([\s\S]*?)```/i);
  const diagram = mermaidMatch ? mermaidMatch[1].trim() : undefined;

  // Strip code blocks, headings, TOC links, HTML comments, and blockquotes-only noise to extract first meaningful text
  const stripped = raw
    .replace(/```[\s\S]*?```/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n');

  const paragraphs: string[] = [];
  let current: string[] = [];

  for (const rawLine of stripped) {
    const line = rawLine.trim();
    if (!line) {
      if (current.length > 0) {
        paragraphs.push(current.join(' '));
        current = [];
      }
      continue;
    }
    // Skip headings and TOC link bullets like "- [Title](#anchor)"
    if (/^#{1,6}\s/.test(line)) continue;
    if (/^[-*]\s+\[[^\]]+\]\(#[^)]+\)/.test(line)) continue;
    if (/^---+$/.test(line)) continue;

    current.push(line);
  }
  if (current.length > 0) {
    paragraphs.push(current.join(' '));
  }

  let body = '';
  for (const p of paragraphs) {
    if (body.length === 0) {
      body = p;
    } else if (body.length + p.length + 2 <= 600) {
      body += '\n\n' + p;
    } else {
      break;
    }
  }

  if (body.length > 620) {
    body = body.slice(0, 597).trimEnd() + '...';
  }

  if (!body) {
    body = `Appunto personale relativo a ${title}. Consulta la mappa concettuale o gli appunti personali curati per i dettagli completi.`;
  }

  return { title: normalizePersonalTitle(title), body, diagram };
}

export function parseMermaidDiagram(diagram: string): ParsedMermaidGraph {
  const lines = diagram.replace(/\r\n/g, '\n').split('\n');
  const nodes: Record<string, string> = {};
  const edges: Array<{ from: string; to: string }> = [];
  const subgraphs: Array<{ title: string; nodeIds: string[] }> = [];

  let currentSubgraph: { title: string; nodeIds: string[] } | null = null;

  const nodeRegex =
    /\b([A-Za-z0-9_]+)\s*(?:\[\s*"?([^\]"]+)"?\s*\]|\(\s*"?([^)"]+)"?\s*\)|\{\s*"?([^}"]+)"?\s*\})/g;

  const edgeRegex =
    /\b([A-Za-z0-9_]+)\b[^-\n]*?(?:-->|-.->|==>|---)\s*(?:\|[^|]+\|\s*)?\b([A-Za-z0-9_]+)\b/;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('%%')) continue;

    const sgMatch = line.match(/^subgraph\s+(.+)$/i);
    if (sgMatch) {
      currentSubgraph = {
        title: sgMatch[1].replace(/^["']|["']$/g, '').trim(),
        nodeIds: [],
      };
      subgraphs.push(currentSubgraph);
      continue;
    }

    if (/^end\s*$/i.test(line)) {
      currentSubgraph = null;
      continue;
    }

    if (/^(graph|flowchart|style|classDef|class|click|linkStyle)\b/i.test(line)) {
      continue;
    }

    let m: RegExpExecArray | null;
    nodeRegex.lastIndex = 0;
    while ((m = nodeRegex.exec(line)) !== null) {
      const id = m[1];
      if (['graph', 'flowchart', 'subgraph', 'end', 'style', 'class', 'click'].includes(id)) {
        continue;
      }
      const label = (m[2] || m[3] || m[4] || id).trim();
      nodes[id] = label;
      if (currentSubgraph && !currentSubgraph.nodeIds.includes(id)) {
        currentSubgraph.nodeIds.push(id);
      }
    }

    const edgeMatch = line.match(edgeRegex);
    if (edgeMatch) {
      const [, from, to] = edgeMatch;
      if (from && to) {
        edges.push({ from, to });
        if (!nodes[from]) nodes[from] = from;
        if (!nodes[to]) nodes[to] = to;
        if (currentSubgraph) {
          if (!currentSubgraph.nodeIds.includes(from)) currentSubgraph.nodeIds.push(from);
          if (!currentSubgraph.nodeIds.includes(to)) currentSubgraph.nodeIds.push(to);
        }
      }
    }
  }

  return { subgraphs, nodes, edges };
}
