import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

type Props = {
  title: string;
  // Pares (x, y). x crece de izquierda a derecha (tiempo o distancia).
  data: { x: number; y: number }[];
  color: string;
  unit: string;
  xLabelStart: string;
  xLabelEnd: string;
  summary?: string;
};

const HEIGHT = 140;
const MAX_POINTS = 120;

// Gráfica de línea sencilla con relleno degradado, dibujada a mano con SVG.
export function LineChart({ title, data, color, unit, xLabelStart, xLabelEnd, summary }: Props) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const pts = downsample(data, MAX_POINTS);
  const ys = pts.map((p) => p.y);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const minX = pts[0]?.x ?? 0;
  const maxX = pts.at(-1)?.x ?? 1;
  const spanY = maxY - minY || 1;
  const spanX = maxX - minX || 1;
  const pad = 6;

  const sx = (x: number) => ((x - minX) / spanX) * width;
  const sy = (y: number) => pad + (1 - (y - minY) / spanY) * (HEIGHT - pad * 2);

  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x)},${sy(p.y)}`).join(' ');
  const area = pts.length > 1 ? `${line} L${sx(maxX)},${HEIGHT} L${sx(minX)},${HEIGHT} Z` : '';

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.header}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {summary && (
          <ThemedText type="small" themeColor="textSecondary">
            {summary}
          </ThemedText>
        )}
      </View>
      {pts.length < 2 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No hay datos suficientes en este trayecto.
        </ThemedText>
      ) : (
        <>
          <View style={styles.chartRow}>
            <View style={styles.yAxis}>
              <ThemedText type="small" themeColor="textSecondary">
                {Math.round(maxY)} {unit}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {Math.round(minY)} {unit}
              </ThemedText>
            </View>
            <View style={styles.chart} onLayout={onLayout}>
              {width > 0 && (
                <Svg width={width} height={HEIGHT}>
                  <Defs>
                    <LinearGradient id={`g-${title}`} x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor={color} stopOpacity={0.35} />
                      <Stop offset="1" stopColor={color} stopOpacity={0.02} />
                    </LinearGradient>
                  </Defs>
                  <Path d={area} fill={`url(#g-${title})`} />
                  <Path
                    d={line}
                    stroke={color}
                    strokeWidth={3}
                    fill="none"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </Svg>
              )}
            </View>
          </View>
          <View style={styles.xAxis}>
            <ThemedText type="small" themeColor="textSecondary">
              {xLabelStart}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {xLabelEnd}
            </ThemedText>
          </View>
        </>
      )}
    </ThemedView>
  );
}

// Si hay muchos puntos, nos quedamos con unos 120 (media por tramos) para que vaya fluido.
function downsample(data: { x: number; y: number }[], max: number) {
  if (data.length <= max) return data;
  const size = data.length / max;
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < max; i++) {
    const chunk = data.slice(Math.floor(i * size), Math.floor((i + 1) * size));
    if (chunk.length === 0) continue;
    out.push({
      x: chunk[Math.floor(chunk.length / 2)].x,
      y: chunk.reduce((s, p) => s + p.y, 0) / chunk.length,
    });
  }
  return out;
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, borderRadius: 20, gap: Spacing.two },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  chartRow: { flexDirection: 'row', gap: Spacing.two },
  yAxis: { justifyContent: 'space-between', height: HEIGHT, minWidth: 64 },
  chart: { flex: 1, height: HEIGHT },
  xAxis: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 72 },
});
