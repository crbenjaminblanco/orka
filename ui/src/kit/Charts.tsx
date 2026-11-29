import { fg, ink, onFg } from '@/theme/ink';
import { useState, type ReactNode, useId } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import { GLOWS , AppText } from '@/ui/Text';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily } from '@/theme/tokens';

export type Point = { key: string; label: string; value: number };

function useWidth(initial = 320) {
  const [width, setWidth] = useState(initial);
  return { width, onLayout: (e: LayoutChangeEvent) => setWidth(Math.max(120, e.nativeEvent.layout.width)) };
}

/** Globo con el valor (relleno de tinta), sobre el punto o la barra elegida. */
function Tooltip({ x, y, text }: { x: number; y: number; text: string }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x, top: y, transform: [{ translateX: -50 }], width: 100, alignItems: 'center' }}>
      <View style={{ backgroundColor: fg(), borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
        <AppText style={{ color: onFg(), fontFamily: fontFamily.bold, fontSize: 12 }} numberOfLines={1}>
          {text}
        </AppText>
      </View>
    </View>
  );
}

/**
 * Barras grises con la elegida en negro y su valor en un globo (toca otra barra para verla).
 */
export function BarChart({ data, format, height = 150, initial }: { data: Point[]; format: (n: number) => string; height?: number; initial?: number }) {
  const { colors } = useAppTheme();
  // Id único: con varias pantallas montadas, un id repetido apunta al degradado de otra.
  const barId = `bar-glow-${useId().replace(/:/g, '')}`;
  const { width, onLayout } = useWidth();
  const [picked, setPicked] = useState(initial ?? data.length - 1);
  const max = Math.max(...data.map((d) => d.value), 1);
  const slot = width / Math.max(data.length, 1);
  const bar = Math.min(28, slot * 0.5);
  const chart = height - 22;
  const top = 30;

  return (
    <View onLayout={onLayout} style={{ height: height + top }}>
      <Svg width={width} height={height + top}>
        <Defs>
          <LinearGradient id={barId} x1="0" y1="0" x2="0" y2="1">
            {GLOWS.dusk.map((color, n) => (
              <Stop key={color} offset={n / (GLOWS.dusk.length - 1)} stopColor={color} />
            ))}
          </LinearGradient>
        </Defs>
        {data.map((d, i) => {
          const h = Math.max(4, (d.value / max) * (chart - 6));
          const x = i * slot + (slot - bar) / 2;
          const on = i === picked;
          return (
            <Rect
              key={d.key}
              x={x}
              y={top + chart - h}
              width={bar}
              height={h}
              rx={Math.min(10, bar / 2)}
              // Barras grises apenas visibles; la elegida con el degradado del acento.
              fill={on ? `url(#${barId})` : ink(0.16)}
              stroke={on ? 'none' : ink(0.22)}
              strokeWidth={1}
            />
          );
        })}
      </Svg>
      {data[picked] && (
        <Tooltip x={picked * slot + slot / 2} y={Math.max(0, top + chart - Math.max(4, (data[picked].value / max) * (chart - 6)) - 30)} text={format(data[picked].value)} />
      )}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row' }}>
        {data.map((d, i) => (
          <Pressable
            key={d.key}
            onPress={() => setPicked(i)}
            accessibilityRole="button"
            accessibilityState={{ selected: i === picked }}
            accessibilityLabel={`${d.label}: ${format(d.value)}`}
            style={{ width: slot, height: height + top, justifyContent: 'flex-end', alignItems: 'center' }}>
            <AppText variant="caption" style={{ color: i === picked ? colors.text : colors.subtle, fontFamily: i === picked ? fontFamily.bold : fontFamily.medium }}>
              {d.label}
            </AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Curva suave con relleno tenue y el punto elegido marcado, como la de gastos. */
export function LineChart({ data, format, height = 150, initial }: { data: Point[]; format: (n: number) => string; height?: number; initial?: number }) {
  const { colors } = useAppTheme();
  const lineId = `line-fill-${useId().replace(/:/g, '')}`;
  const { width, onLayout } = useWidth();
  const [picked, setPicked] = useState(initial ?? data.length - 1);
  const top = 34;
  const chart = height - 22;
  const max = Math.max(...data.map((d) => d.value), 1);
  const min = Math.min(...data.map((d) => d.value), 0);
  const span = Math.max(max - min, 1);
  const slot = width / Math.max(data.length, 1);
  const pts = data.map((d, i) => ({ x: i * slot + slot / 2, y: top + 6 + (1 - (d.value - min) / span) * (chart - 16) }));

  // Curva suave (Catmull-Rom a Bézier).
  let path = '';
  pts.forEach((p, i) => {
    if (i === 0) {
      path = `M${p.x},${p.y}`;
      return;
    }
    const p0 = pts[i - 2] ?? pts[i - 1];
    const p1 = pts[i - 1];
    const p3 = pts[i + 1] ?? p;
    const c1x = p1.x + (p.x - p0.x) / 6;
    const c1y = p1.y + (p.y - p0.y) / 6;
    const c2x = p.x - (p3.x - p1.x) / 6;
    const c2y = p.y - (p3.y - p1.y) / 6;
    path += ` C${c1x},${c1y} ${c2x},${c2y} ${p.x},${p.y}`;
  });
  const area = pts.length ? `${path} L${pts[pts.length - 1].x},${top + chart} L${pts[0].x},${top + chart} Z` : '';
  const sel = pts[picked];

  return (
    <View onLayout={onLayout} style={{ height: height + top }}>
      <Svg width={width} height={height + top}>
        <Defs>
          <LinearGradient id={lineId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.text} stopOpacity="0.10" />
            <Stop offset="1" stopColor={colors.text} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Path d={area} fill={`url(#${lineId})`} />
        <Path d={path} stroke={colors.text} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        {sel && (
          <>
            <Line x1={sel.x} x2={sel.x} y1={sel.y} y2={top + chart} stroke={colors.text} strokeWidth={1} strokeDasharray="3 4" />
            <Circle cx={sel.x} cy={sel.y} r={6} fill={colors.surface} stroke={colors.text} strokeWidth={2.5} />
          </>
        )}
      </Svg>
      {sel && data[picked] && <Tooltip x={sel.x} y={Math.max(0, sel.y - 34)} text={format(data[picked].value)} />}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row' }}>
        {data.map((d, i) => (
          <Pressable
            key={d.key}
            onPress={() => setPicked(i)}
            accessibilityRole="button"
            accessibilityState={{ selected: i === picked }}
            accessibilityLabel={`${d.label}: ${format(d.value)}`}
            style={{ width: slot, height: height + top, justifyContent: 'flex-end', alignItems: 'center' }}>
            <AppText variant="caption" style={{ color: i === picked ? colors.text : colors.subtle, fontFamily: i === picked ? fontFamily.bold : fontFamily.medium }}>
              {d.label}
            </AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Anillo de avance con texto al centro, como "Cuotas pendientes 1/3". */
export function Ring({ value, size = 72, stroke = 7, center, sub, color }: { value: number; size?: number; stroke?: number; center: string; sub?: string; color?: string }) {
  const { colors } = useAppTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityLabel={`${center}${sub ? ` ${sub}` : ''}`}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceAlt} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color ?? colors.primary}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c * pct} ${c}`}
          strokeLinecap="round"
        />
      </Svg>
      <AppText style={{ fontFamily: fontFamily.bold, fontSize: size * 0.22, color: colors.text }}>{center}</AppText>
      {sub ? (
        <AppText variant="caption" tone="muted" style={{ fontSize: 10.5, lineHeight: 12 }}>
          {sub}
        </AppText>
      ) : null}
    </View>
  );
}

/** Barra apilada en partes con su color (reparto del salario). */
export function StackBar({ parts, height = 12 }: { parts: { key: string; value: number; color: string }[]; height?: number }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', height, borderRadius: 999, overflow: 'hidden', backgroundColor: colors.surfaceAlt, gap: 3 }}>
      {parts.filter((p) => p.value > 0).map((p) => (
        <View key={p.key} style={{ flex: p.value, backgroundColor: p.color, borderRadius: 999 }} />
      ))}
    </View>
  );
}

/**
 * Dona: cada parte es un arco con 2° de aire entre arcos (los finos siguen viéndose). Al tocar una
 * parte en la lista, la dona la resalta y el centro dice su porcentaje; sin selección, el centro
 * muestra el total.
 */
export function Donut({
  parts,
  selected,
  center,
  size = 196,
  thickness = 22,
}: {
  parts: { key: string; value: number; color: string }[];
  selected?: string | null;
  center: ReactNode;
  size?: number;
  thickness?: number;
}) {
  const { colors } = useAppTheme();
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = size / 2;
  const GAP = parts.length > 1 ? 2.5 : 0;
  const MIN = 4; // grados mínimos para que una parte chica se vea
  const raw = parts.map((p) => (p.value / total) * 360);
  const extra = raw.reduce((s, a) => s + Math.max(0, MIN - a), 0);
  const big = raw.reduce((s, a) => s + (a > MIN ? a : 0), 0) || 1;
  const sweeps = raw.map((a) => (a < MIN ? MIN : a - (extra * a) / big));
  const pt = (deg: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return `${(c + r * Math.cos(rad)).toFixed(2)} ${(c + r * Math.sin(rad)).toFixed(2)}`;
  };
  const starts = sweeps.map((_, i) => sweeps.slice(0, i).reduce((s, a) => s + a, 0));
  const arcs = parts.map((p, i) => {
    const a0 = starts[i] + GAP / 2;
    const a1 = starts[i] + sweeps[i] - GAP / 2;
    const large = a1 - a0 > 180 ? 1 : 0;
    return { ...p, d: `M${pt(a0)} A${r} ${r} 0 ${large} 1 ${pt(Math.max(a0 + 0.01, a1))}` };
  });
  return (
    <View style={{ width: size, height: size, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={c} cy={c} r={r} stroke={colors.track} strokeWidth={thickness} fill="none" opacity={0.4} />
        {arcs.map((a) => (
          <Path
            key={a.key}
            d={a.d}
            stroke={a.color}
            strokeWidth={selected === a.key ? thickness + 6 : thickness}
            strokeOpacity={selected && selected !== a.key ? 0.35 : 1}
            fill="none"
          />
        ))}
      </Svg>
      <View style={{ alignItems: 'center', maxWidth: size - thickness * 2 - 16 }}>{center}</View>
    </View>
  );
}
