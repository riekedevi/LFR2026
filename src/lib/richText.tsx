import React from 'react';

type TextAlign = 'left' | 'center' | 'right' | 'justify';

const ALLOWED_ALIGNS = new Set<TextAlign>(['left', 'center', 'right', 'justify']);

function parseSafeAlign(el: Element): TextAlign | undefined {
  const inline = (el as HTMLElement).style?.textAlign?.toLowerCase() as TextAlign | undefined;
  if (inline && ALLOWED_ALIGNS.has(inline)) return inline;
  const attr = el.getAttribute('align')?.toLowerCase() as TextAlign | undefined;
  if (attr && ALLOWED_ALIGNS.has(attr)) return attr;
  return undefined;
}

/**
 * Pure-DOM sanitizer for saving rich text HTML from the editor.
 * Allows only <p>, <br>, <strong>, <b>, <em>, <i>, <u>, and text-align on <p>.
 */
export function sanitizeRichTextForSave(rawHtml: string): string {
  if (!rawHtml || !rawHtml.trim()) return '';
  if (typeof DOMParser === 'undefined') {
    return rawHtml.replace(/<[^>]*>/g, '');
  }

  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');

  const serializeChildren = (parent: Node): string => {
    let out = '';
    parent.childNodes.forEach((child) => {
      out += serializeNode(child);
    });
    return out;
  };

  const escapeText = (text: string): string =>
    text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const serializeNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeText(node.textContent || '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';

    const el = node as Element;
    const tag = el.tagName.toLowerCase();

    if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object' || tag === 'embed') {
      return '';
    }
    if (tag === 'br') return '<br />';
    if (tag === 'strong' || tag === 'b') {
      const inner = serializeChildren(el);
      return inner ? `<strong>${inner}</strong>` : '';
    }
    if (tag === 'em' || tag === 'i') {
      const inner = serializeChildren(el);
      return inner ? `<em>${inner}</em>` : '';
    }
    if (tag === 'u') {
      const inner = serializeChildren(el);
      return inner ? `<u>${inner}</u>` : '';
    }
    if (tag === 'p' || tag === 'div') {
      const align = parseSafeAlign(el);
      const inner = serializeChildren(el);
      const styleAttr = align && align !== 'left' ? ` style="text-align:${align}"` : '';
      return `<p${styleAttr}>${inner || '<br />'}</p>`;
    }
    return serializeChildren(el);
  };

  const result = serializeChildren(doc.body).trim();
  if (!result) return '';
  // Wrap stray top-level text in <p> if needed
  if (!result.startsWith('<p')) {
    return `<p>${result}</p>`;
  }
  return result;
}

/**
 * Pure React renderer for saved letter content.
 * Never uses dangerouslySetInnerHTML.
 */
export function renderRichTextToReact(content: string): React.ReactNode[] {
  if (!content || !content.trim()) return [];

  // Handle legacy plain text (no HTML tags) gracefully
  if (!/<[a-z][\s\S]*>/i.test(content)) {
    return content
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter(Boolean)
      .map((block, idx) => (
        <p key={idx} className="mb-5 leading-[1.9] text-[#520F2A]">
          {block.split('\n').map((line, lIdx, arr) => (
            <React.Fragment key={lIdx}>
              {line}
              {lIdx < arr.length - 1 ? <br /> : null}
            </React.Fragment>
          ))}
        </p>
      ));
  }

  if (typeof DOMParser === 'undefined') {
    return [<p key={0}>{content.replace(/<[^>]*>/g, '')}</p>];
  }

  const doc = new DOMParser().parseFromString(content, 'text/html');
  let keySeq = 0;

  const convertInline = (node: Node): React.ReactNode => {
    const key = keySeq++;
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const el = node as Element;
    const tag = el.tagName.toLowerCase();

    if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object' || tag === 'embed') {
      return null;
    }
    if (tag === 'br') return <br key={key} />;

    const children = Array.from(el.childNodes).map(convertInline);

    if (tag === 'strong' || tag === 'b') {
      return (
        <strong key={key} className="font-semibold text-[#4A0D25]">
          {children}
        </strong>
      );
    }
    if (tag === 'em' || tag === 'i') {
      return (
        <em key={key} className="italic">
          {children}
        </em>
      );
    }
    if (tag === 'u') {
      return (
        <u key={key} className="underline decoration-[#FF5C9C] underline-offset-4">
          {children}
        </u>
      );
    }
    return <React.Fragment key={key}>{children}</React.Fragment>;
  };

  const blocks: React.ReactNode[] = [];

  Array.from(doc.body.childNodes).forEach((node) => {
    const key = keySeq++;
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim();
      if (text) {
        blocks.push(
          <p key={key} className="mb-5 leading-[1.9] text-[#520F2A]">
            {text}
          </p>
        );
      }
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object' || tag === 'embed') {
      return;
    }
    const align = parseSafeAlign(el);
    const alignClass =
      align === 'center'
        ? 'text-center'
        : align === 'right'
        ? 'text-right'
        : align === 'justify'
        ? 'text-justify'
        : 'text-left';
    const children = Array.from(el.childNodes).map(convertInline);
    const isEmptyLine =
      el.childNodes.length === 0 ||
      (el.childNodes.length === 1 && el.firstChild?.nodeName.toLowerCase() === 'br');

    blocks.push(
      <p
        key={key}
        className={`${isEmptyLine ? 'mb-4 h-3' : 'mb-5 leading-[1.9]'} ${alignClass} text-[#520F2A]`}
      >
        {isEmptyLine ? null : children}
      </p>
    );
  });

  return blocks;
}

export function stripHtmlToPlainText(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return html.replace(/<[^>]*>/g, '');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent || '').trim();
}
