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

  // Preserve short non-mermaid fenced code blocks (<= 10 lines, e.g. directory trees),
  // remove mermaid and long code blocks, and strip HTML comments.
  const withoutNoise = raw
    .replace(/```(\w*)\s*\n([\s\S]*?)```/g, (_match, lang: string, code: string) => {
      if (String(lang).toLowerCase() === 'mermaid') return '\n';
      const codeLines = code.replace(/\r\n/g, '\n').trimEnd().split('\n');
      if (codeLines.length <= 10) {
        return `\n\`\`\`${lang || ''}\n${codeLines.join('\n')}\n\`\`\`\n`;
      }
      return '\n';
    })
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n');

  const blocks: string[] = [];
  let proseLines: string[] = [];
  let listLines: string[] = [];
  let inFence = false;
  let fenceLines: string[] = [];

  const flushProse = () => {
    if (proseLines.length > 0) {
      blocks.push(proseLines.join(' '));
      proseLines = [];
    }
  };
  const flushList = () => {
    if (listLines.length > 0) {
      blocks.push(listLines.join('\n'));
      listLines = [];
    }
  };

  for (const rawLine of withoutNoise) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('```')) {
      flushProse();
      flushList();
      if (!inFence) {
        inFence = true;
        fenceLines = [rawLine.trimEnd()];
      } else {
        fenceLines.push(rawLine.trimEnd());
        blocks.push(fenceLines.join('\n'));
        fenceLines = [];
        inFence = false;
      }
      continue;
    }

    if (inFence) {
      fenceLines.push(rawLine.trimEnd());
      continue;
    }

    if (!trimmed) {
      flushProse();
      flushList();
      continue;
    }

    // Skip headings, horizontal rules, and TOC anchor links like "- [Title](#anchor)"
    if (/^#{1,6}\s/.test(trimmed)) {
      flushProse();
      flushList();
      continue;
    }
    if (/^[-*]\s+\[[^\]]+\]\(#[^)]+\)/.test(trimmed)) continue;
    if (/^---+$/.test(trimmed)) {
      flushProse();
      flushList();
      continue;
    }

    const isListItem = /^([-*+]|\d+\.)\s+/.test(trimmed);
    if (isListItem) {
      flushProse();
      const indent = rawLine.match(/^(\s*)/)?.[1]?.length ?? 0;
      const prefix = indent >= 2 ? '  ' : '';
      listLines.push(`${prefix}${trimmed}`);
    } else if (listLines.length > 0 && rawLine.startsWith('  ')) {
      listLines[listLines.length - 1] += ` ${trimmed}`;
    } else {
      flushList();
      proseLines.push(trimmed);
    }
  }
  flushProse();
  flushList();

  let body = '';
  for (const block of blocks) {
    if (body.length === 0) {
      body = block;
    } else {
      const needsListCompletion = body.trimEnd().endsWith(':');
      const limit = needsListCompletion ? 1250 : 850;
      if (body.length + block.length + 2 <= limit) {
        body += '\n\n' + block;
      } else {
        break;
      }
    }
  }

  // Final safety guard: never end abruptly on a dangling colon ":"
  while (body.trimEnd().endsWith(':')) {
    const lastBreak = body.lastIndexOf('\n\n');
    if (lastBreak > 0) {
      body = body.slice(0, lastBreak).trimEnd();
    } else {
      body = body.trimEnd().slice(0, -1).trimEnd() + '.';
      break;
    }
  }

  if (body.length > 1300) {
    body = body.slice(0, 1297).trimEnd() + '...';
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
