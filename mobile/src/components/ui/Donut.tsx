import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { ReactNode } from 'react';

export interface DonutSlice {
  value: number;
  color: string;
}

interface DonutProps {
  slices: DonutSlice[];
  size?: number;
  /** Ring thickness. */
  thickness?: number;
  /** Gap between slices, in degrees. */
  padAngle?: number;
  /** Content rendered in the hole (e.g. the income figure). */
  center?: ReactNode;
}

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

/** SVG path for a donut segment between two angles. */
function segmentPath(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  start: number,
  end: number,
): string {
  const largeArc = end - start > 180 ? 1 : 0;
  const so = polar(cx, cy, rOuter, start);
  const eo = polar(cx, cy, rOuter, end);
  const si = polar(cx, cy, rInner, end);
  const ei = polar(cx, cy, rInner, start);
  return [
    `M ${so.x} ${so.y}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${eo.x} ${eo.y}`,
    `L ${si.x} ${si.y}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${ei.x} ${ei.y}`,
    'Z',
  ].join(' ');
}

/** Donut chart (paycheck breakdown) — pure SVG, no chart library. */
export function Donut({
  slices,
  size = 176,
  thickness = 28,
  padAngle = 2,
  center,
}: DonutProps) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const cx = size / 2;
  const rOuter = size / 2;
  const rInner = rOuter - thickness;

  const visible = slices.filter((s) => s.value > 0);
  const gaps = visible.length > 1 ? padAngle : 0;
  const available = 360 - gaps * visible.length;

  const segments: { d: string; color: string }[] = [];
  let cursor = 0;
  for (const s of visible) {
    const sweep = total > 0 ? (s.value / total) * available : 0;
    const end = cursor + Math.max(sweep, 0.01);
    segments.push({
      d: segmentPath(cx, cx, rOuter, rInner, cursor, end),
      color: s.color,
    });
    cursor = end + gaps;
  }

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {segments.map((s, i) => (
          <Path key={i} d={s.d} fill={s.color} />
        ))}
      </Svg>
      {center ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            inset: 0,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {center}
        </View>
      ) : null}
    </View>
  );
}
