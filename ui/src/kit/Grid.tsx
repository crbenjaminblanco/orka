import { Children, isValidElement, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { space } from '@/theme/tokens';
import { useSite } from '@/ui/useWide';

/** Bloque que ocupa todo el ancho de la cuadrícula (por ejemplo, una fila de indicadores o una lista larga). */
export function Full({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

/** Columnas según el ancho real del contenido, con tope por pantalla. */
function columnsFor(width: number, max: number) {
  const fit = width >= 960 ? 3 : width >= 640 ? 2 : 1;
  return Math.min(fit, max);
}

/**
 * Tarjetas de una pantalla. En el teléfono, una debajo de otra como siempre.
 * En el sitio (computadora), columnas que se apilan sin huecos: cada tarjeta va, en orden, a la columna
 * más corta, y lo envuelto en <Full> corta a lo ancho.
 */
export function Grid({ children, max = 3 }: { children: ReactNode; max?: number }) {
  const site = useSite();
  const [width, setWidth] = useState(0);
  const [heights, setHeights] = useState<Record<number, number>>({});
  const measure = (index: number, h: number) => setHeights((prev) => (Math.abs((prev[index] ?? 0) - h) < 1 ? prev : { ...prev, [index]: h }));
  const items = Children.toArray(children);

  if (!site) return <View style={{ gap: space.lg }}>{items}</View>;

  const gap = space.xl;
  const cols = columnsFor(width, max);

  // Tramos: lo que va a lo ancho corta; lo demás va, en orden, a la columna más corta (por su alto real).
  const blocks: ReactNode[] = [];
  let run: { node: ReactNode; index: number }[] = [];
  const flush = () => {
    if (!run.length) return;
    const columns: { node: ReactNode; index: number }[][] = Array.from({ length: cols }, () => []);
    const filled = Array(cols).fill(0) as number[];
    for (const entry of run) {
      const c = filled.indexOf(Math.min(...filled));
      columns[c].push(entry);
      filled[c] += (heights[entry.index] ?? 200) + gap;
    }
    blocks.push(
      <View key={`run-${blocks.length}`} style={{ flexDirection: 'row', gap, alignItems: 'flex-start' }}>
        {columns.map((col, c) => (
          <View key={c} style={{ flex: 1, minWidth: 0, gap }}>
            {col.map(({ node, index }) => (
              <View key={index} onLayout={(e) => measure(index, e.nativeEvent.layout.height)}>
                {node}
              </View>
            ))}
          </View>
        ))}
      </View>,
    );
    run = [];
  };
  items.forEach((item, index) => {
    if (isValidElement(item) && item.type === Full) {
      flush();
      blocks.push(<View key={`full-${index}`}>{item}</View>);
    } else run.push({ node: item, index });
  });
  flush();

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ gap }}>
      {blocks}
    </View>
  );
}
