export type PageParts = {
  lang: string;
  htmlClass: string;
  htmlPrefix: string;
  htmlItemtype: string;
  htmlItemscope: boolean;
  bodyClass: string;
  headHtml: string;
  headerHtml: string;
  mainHtml: string;
  footerHtml: string;
  tailHtml: string;
};

type SplitPageOptions = {
  onWarning?: (message: string) => void;
};

type TagToken = {
  name: string;
  start: number;
  end: number;
  closing: boolean;
  selfClosing: boolean;
  raw: string;
};

type ElementMatch = TagToken & {
  closeStart: number;
  closeEnd: number;
};

const RAW_TEXT_ELEMENTS = new Set([
  'iframe',
  'noscript',
  'script',
  'style',
  'textarea',
  'title',
  'xmp',
]);

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  apos: "'",
  gt: '>',
  lt: '<',
  nbsp: '\u00a0',
  quot: '"',
};

export class PageSplitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PageSplitError';
  }
}

function startsWithIgnoreCase(source: string, position: number, search: string) {
  return source.slice(position, position + search.length).toLowerCase() === search;
}

function findTagEnd(source: string, from: number) {
  let quote = '';

  for (let position = from; position < source.length; position += 1) {
    const character = source[position];

    if (quote) {
      if (character === quote) quote = '';
      continue;
    }

    if (character === '"' || character === "'") {
      quote = character;
      continue;
    }

    if (character === '>') return position + 1;
  }

  return -1;
}

function skipRawTextElement(source: string, tag: TagToken) {
  const closingPrefix = `</${tag.name}`;
  let position = tag.end;

  while ((position = source.indexOf('<', position)) !== -1) {
    if (startsWithIgnoreCase(source, position, closingPrefix)) {
      const boundary = source[position + closingPrefix.length];
      if (boundary === '>' || boundary === '/' || /\s/.test(boundary ?? '')) {
        const end = findTagEnd(source, position + closingPrefix.length);
        if (end === -1) {
          throw new PageSplitError(`Unterminated closing ${tag.name} tag`);
        }
        return end;
      }
    }
    position += 1;
  }

  throw new PageSplitError(`Missing closing </${tag.name}> tag`);
}

function findNextTag(source: string, from: number): TagToken | null {
  let position = source.indexOf('<', from);

  while (position !== -1) {
    if (source.startsWith('<!--', position)) {
      const commentEnd = source.indexOf('-->', position + 4);
      if (commentEnd === -1) throw new PageSplitError('Unterminated HTML comment');
      position = source.indexOf('<', commentEnd + 3);
      continue;
    }

    if (source.startsWith('<![CDATA[', position)) {
      const cdataEnd = source.indexOf(']]>', position + 9);
      if (cdataEnd === -1) throw new PageSplitError('Unterminated CDATA section');
      position = source.indexOf('<', cdataEnd + 3);
      continue;
    }

    const firstCharacter = source[position + 1];

    if (firstCharacter === '!' || firstCharacter === '?') {
      const declarationEnd = findTagEnd(source, position + 2);
      if (declarationEnd === -1) throw new PageSplitError('Unterminated HTML declaration');
      position = source.indexOf('<', declarationEnd);
      continue;
    }

    const closing = firstCharacter === '/';
    let nameStart = position + (closing ? 2 : 1);

    while (/\s/.test(source[nameStart] ?? '')) nameStart += 1;

    if (!/[A-Za-z]/.test(source[nameStart] ?? '')) {
      position = source.indexOf('<', position + 1);
      continue;
    }

    let nameEnd = nameStart + 1;
    while (/[A-Za-z0-9:_-]/.test(source[nameEnd] ?? '')) nameEnd += 1;

    const followingCharacter = source[nameEnd];
    if (
      followingCharacter !== undefined &&
      !/[\s/>]/.test(followingCharacter)
    ) {
      position = source.indexOf('<', nameEnd);
      continue;
    }

    const end = findTagEnd(source, nameEnd);
    if (end === -1) {
      throw new PageSplitError(
        `Unterminated ${source.slice(nameStart, nameEnd)} tag`,
      );
    }

    const raw = source.slice(position, end);

    return {
      name: source.slice(nameStart, nameEnd).toLowerCase(),
      start: position,
      end,
      closing,
      selfClosing: !closing && /\/\s*>$/.test(raw),
      raw,
    };
  }

  return null;
}

function findOpeningTag(source: string, name: string, from: number) {
  let position = from;

  while (position < source.length) {
    const tag = findNextTag(source, position);
    if (!tag) return null;

    if (!tag.closing && tag.name === name) return tag;

    if (!tag.closing && !tag.selfClosing && RAW_TEXT_ELEMENTS.has(tag.name)) {
      position = skipRawTextElement(source, tag);
    } else {
      position = tag.end;
    }
  }

  return null;
}

function findMatchingElement(source: string, name: string, from: number) {
  const opening = findOpeningTag(source, name, from);
  if (!opening) throw new PageSplitError(`Missing <${name}> tag`);

  let depth = 1;
  let position = opening.end;

  while (position < source.length) {
    const tag = findNextTag(source, position);
    if (!tag) throw new PageSplitError(`Missing closing </${name}> tag`);

    if (!tag.closing && !tag.selfClosing && RAW_TEXT_ELEMENTS.has(tag.name)) {
      position = skipRawTextElement(source, tag);
      continue;
    }

    if (tag.name === name) {
      if (tag.closing) {
        depth -= 1;
        if (depth === 0) {
          return {
            ...opening,
            closeStart: tag.start,
            closeEnd: tag.end,
          } satisfies ElementMatch;
        }
      } else if (!tag.selfClosing) {
        depth += 1;
      }
    }

    position = tag.end;
  }

  throw new PageSplitError(`Missing closing </${name}> tag`);
}

function findClosingTag(source: string, name: string, from: number) {
  let position = from;

  while (position < source.length) {
    const tag = findNextTag(source, position);
    if (!tag) break;

    if (!tag.closing && !tag.selfClosing && RAW_TEXT_ELEMENTS.has(tag.name)) {
      position = skipRawTextElement(source, tag);
      continue;
    }

    if (tag.closing && tag.name === name) return tag;
    position = tag.end;
  }

  throw new PageSplitError(`Missing closing </${name}> tag`);
}

function countOpeningTags(
  source: string,
  name: string,
  from: number,
  to: number,
) {
  let count = 0;
  let position = from;

  while (position < to) {
    const tag = findNextTag(source, position);
    if (!tag || tag.start >= to) break;

    if (!tag.closing && tag.name === name && !tag.selfClosing) count += 1;

    if (!tag.closing && !tag.selfClosing && RAW_TEXT_ELEMENTS.has(tag.name)) {
      position = skipRawTextElement(source, tag);
    } else {
      position = tag.end;
    }
  }

  return count;
}

function decodeEntities(value: string) {
  return value.replace(
    /&(?:#(\d+)|#x([0-9a-f]+)|([a-z][a-z0-9]+));/gi,
    (entity, decimal: string, hexadecimal: string, named: string) => {
      if (decimal) return String.fromCodePoint(Number(decimal));
      if (hexadecimal) return String.fromCodePoint(Number.parseInt(hexadecimal, 16));

      const replacement = NAMED_ENTITIES[named.toLowerCase()];
      return replacement ?? entity;
    },
  );
}

function readAttribute(tag: string, name: string) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(
    `\\s${escapedName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
    'i',
  ).exec(tag);

  if (!match) return '';

  return decodeEntities(match[1] ?? match[2] ?? match[3] ?? '');
}

export function splitPage(
  source: string,
  options: SplitPageOptions = {},
): PageParts {
  const htmlOpening = findOpeningTag(source, 'html', 0);
  if (!htmlOpening) throw new PageSplitError('Missing <html> tag');

  const lang = readAttribute(htmlOpening.raw, 'lang');
  if (!lang) throw new PageSplitError('Missing lang attribute on <html>');

  const head = findMatchingElement(source, 'head', htmlOpening.end);
  const bodyOpening = findOpeningTag(source, 'body', head.closeEnd);
  if (!bodyOpening) throw new PageSplitError('Missing <body> tag');

  const header = findMatchingElement(source, 'header', bodyOpening.end);
  const main = findMatchingElement(source, 'main', header.closeEnd);
  const footer = findMatchingElement(source, 'footer', main.closeEnd);
  const bodyClosing = findClosingTag(source, 'body', footer.closeEnd);

  if (
    !(
      head.start < head.closeEnd &&
      head.closeEnd <= bodyOpening.start &&
      bodyOpening.end <= header.start &&
      header.closeEnd <= main.start &&
      main.closeEnd <= footer.start &&
      footer.closeEnd <= bodyClosing.start
    )
  ) {
    throw new PageSplitError('Page elements are outside the expected document order');
  }

  const mainCount = countOpeningTags(
    source,
    'main',
    bodyOpening.end,
    bodyClosing.start,
  );

  if (mainCount > 1) {
    options.onWarning?.(
      `found ${mainCount} <main> elements; using the first at offset ${main.start}`,
    );
  }

  return {
    lang,
    htmlClass: readAttribute(htmlOpening.raw, 'class'),
    htmlPrefix: readAttribute(htmlOpening.raw, 'prefix'),
    htmlItemtype: readAttribute(htmlOpening.raw, 'itemtype'),
    htmlItemscope: /(?:^|\s)itemscope(?:\s|=|>)/i.test(htmlOpening.raw),
    bodyClass: readAttribute(bodyOpening.raw, 'class'),
    headHtml: source.slice(head.end, head.closeStart),
    headerHtml: source.slice(header.start, header.closeEnd),
    mainHtml: source.slice(main.start, main.closeEnd),
    footerHtml: source.slice(footer.start, footer.closeEnd),
    tailHtml: source.slice(footer.closeEnd, bodyClosing.start),
  };
}
