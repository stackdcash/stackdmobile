import Svg, { Polyline } from 'react-native-svg';
import { colors } from '@/lib/theme';

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
}

/** Minimal SVG trend line — used for the 4-week category trend. */
export function Sparkline({
  data,
  width = 56,
  height = 22,
  color = colors.accent,
}: SparklineProps) {
  if (data.length === 0) return null;

  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const step = data.length > 1 ? (width - 4) / (data.length - 1) : 0;

  const points = data
    .map((v, i) => {
      const x = 2 + i * step;
      const y = 2 + (height - 4) - ((v - min) / range) * (height - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <Svg width={width} height={height}>
      <Polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
