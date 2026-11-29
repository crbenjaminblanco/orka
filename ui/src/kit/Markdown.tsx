import { ink, fg } from '@/theme/ink';
import { Fragment, type ReactNode } from 'react';
import { View } from 'react-native';

import { fontFamily, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';

/**
 * Markdown mínimo para las respuestas de Orka, pensado para leerse en el teléfono:
 * párrafos, **negrita** (las cifras), *cursiva*, `código`, listas con viñeta o numeradas,
 * títulos (# / ## / ###, o una línea entera en negrita) y tablas simples convertidas en filas.
 * Funciona con texto a medias: mientras llega el streaming, un `**` sin cerrar se muestra limpio.
 */
type Block =
  | { kind: 'p'; text: string }
  | { kind: 'h'; text: string }
  | { kind: 'li'; text: string; marker: string; depth: number }
  | { kind: 'row'; cells: string[] }
  | { kind: 'gap' };

function parse(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.replace(/\r/g, '').split('\n');
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: 'p', text: para.join(' ') });
    para = [];
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      flush();
      if (blocks.length && blocks[blocks.length - 1].kind !== 'gap') blocks.push({ kind: 'gap' });
      continue;
    }
    const heading = /^#{1,4}\s+(.*)$/.exec(trimmed) ?? /^\*\*([^*]+)\*\*:?$/.exec(trimmed);
    const bullet = /^(\s*)[-*•]\s+(.*)$/.exec(line);
    const ordered = /^(\s*)(\d+)[.)]\s+(.*)$/.exec(line);
    if (/^\|?\s*:?-{3,}/.test(trimmed)) continue; // separador de tabla
    if (trimmed.startsWith('|')) {
      flush();
      const cells = trimmed.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      blocks.push({ kind: 'row', cells });
    } else if (heading) {
      flush();
      blocks.push({ kind: 'h', text: heading[1] });
    } else if (bullet) {
      flush();
      blocks.push({ kind: 'li', text: bullet[2], marker: '•', depth: bullet[1].length >= 2 ? 1 : 0 });
    } else if (ordered) {
      flush();
      blocks.push({ kind: 'li', text: ordered[3], marker: `${ordered[2]}.`, depth: ordered[1].length >= 2 ? 1 : 0 });
    } else {
      para.push(trimmed);
    }
  }
  flush();
  while (blocks.length && blocks[blocks.length - 1].kind === 'gap') blocks.pop();
  return blocks;
}

/** Negrita, cursiva y código dentro de una línea. Marcas sin cerrar (texto a medias) se ocultan. */
function inline(text: string, color: string, strong: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const token = m[0];
    if (token.startsWith('**')) {
      out.push(
        <AppText key={i++} style={{ fontFamily: fontFamily.semibold, color: strong }}>
          {token.slice(2, -2)}
        </AppText>,
      );
    } else if (token.startsWith('`')) {
      out.push(
        <AppText key={i++} style={{ fontFamily: fontFamily.medium, color: strong }}>
          {token.slice(1, -1)}
        </AppText>,
      );
    } else {
      out.push(
        <AppText key={i++} style={{ fontStyle: 'italic', color }}>
          {token.slice(1, -1)}
        </AppText>,
      );
    }
    last = m.index + token.length;
  }
  if (last < text.length) out.push(text.slice(last).replace(/\*\*?$/, '').replace(/\*\*(?=[^*]*$)/, ''));
  return out;
}

export function Markdown({ text, color = fg(), strong = fg(), size = 15.5 }: { text: string; color?: string; strong?: string; size?: number }) {
  const line = Math.round(size * 1.45);
  const body = { color, fontSize: size, lineHeight: line, fontFamily: fontFamily.regular };
  return (
    <View style={{ gap: 6 }}>
      {parse(text).map((b, i) => {
        if (b.kind === 'gap') return <View key={i} style={{ height: 4 }} />;
        if (b.kind === 'h')
          return (
            <AppText key={i} accessibilityRole="header" style={{ ...body, fontFamily: fontFamily.semibold, color: strong, marginTop: i ? 4 : 0 }}>
              {inline(b.text, color, strong)}
            </AppText>
          );
        if (b.kind === 'li')
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 8, paddingLeft: b.depth * 16 }}>
              <AppText style={{ ...body, minWidth: b.marker === '•' ? 10 : 18, color: strong, fontFamily: fontFamily.medium }}>{b.marker}</AppText>
              <AppText style={{ ...body, flex: 1 }} selectable>
                {inline(b.text, color, strong)}
              </AppText>
            </View>
          );
        if (b.kind === 'row')
          return (
            <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md, paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: ink(0.18) }}>
              {b.cells.map((c, j) => (
                <AppText key={j} style={{ ...body, flexShrink: 1, textAlign: j === b.cells.length - 1 && j > 0 ? 'right' : 'left' }}>
                  {inline(c, color, strong)}
                </AppText>
              ))}
            </View>
          );
        return (
          <AppText key={i} style={body} selectable>
            {inline(b.text, color, strong).map((n, k) => (
              <Fragment key={k}>{n}</Fragment>
            ))}
          </AppText>
        );
      })}
    </View>
  );
}
