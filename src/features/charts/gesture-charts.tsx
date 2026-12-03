import { useMemo, type ComponentProps } from 'react';
import { useDerivedValue } from 'react-native-reanimated';
import { Circle, RoundedRect, Text as SkiaText, type SkFont } from 'react-native-skia';
import {
  CartesianChart,
  useChartPressState,
  useChartTransformState,
  type ChartPressState,
} from 'victory-native';
import type { ChartDatum } from './chart-model';

type GestureChartProps = Pick<
  ComponentProps<typeof CartesianChart<ChartDatum, 'x', 'primary'>>,
  | 'data'
  | 'xKey'
  | 'explicitSize'
  | 'padding'
  | 'domain'
  | 'domainPadding'
  | 'xAxis'
  | 'yAxis'
  | 'frame'
  | 'children'
> & {
  palette: readonly [string, string, string];
  locale: string;
  readoutFont: SkFont;
  readoutBackground: string;
};

export function PanZoomChart({
  palette: _palette,
  locale: _locale,
  readoutFont: _font,
  readoutBackground: _background,
  ...props
}: GestureChartProps) {
  const { state } = useChartTransformState();
  return (
    <CartesianChart
      {...props}
      yKeys={['primary']}
      transformState={state}
      transformConfig={{
        pan: { dimensions: 'x', activeOffsetX: [-16, 16], failOffsetY: [-10, 10] },
        pinch: { dimensions: 'x' },
      }}
    />
  );
}

const initialPress = { x: 0, y: { primary: 0 } };

export function PressTrackingChart({
  children,
  palette,
  locale,
  readoutFont,
  readoutBackground,
  transformState,
  ...props
}: GestureChartProps & { transformState?: ReturnType<typeof useChartTransformState>['state'] }) {
  const first = useChartPressState(initialPress);
  const second = useChartPressState(initialPress);
  const { data } = props;
  const labels = useMemo(() => {
    const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    return data.map(({ x, primary }) => `X: ${format.format(x)}   Y: ${format.format(primary)}`);
  }, [data, locale]);
  const width = useMemo(
    () => Math.max(0, ...labels.map((label) => readoutFont.measureText(label).width)) + 12,
    [labels, readoutFont],
  );
  return (
    <CartesianChart
      {...props}
      yKeys={['primary']}
      chartPressState={[first.state, second.state]}
      transformState={transformState}
      transformConfig={
        transformState
          ? { pan: { dimensions: 'x', activeOffsetX: [-8, 8] }, pinch: { dimensions: 'x' } }
          : undefined
      }
      // A hold selects a point; an immediate drag can pan the standalone chart.
      chartPressConfig={{ pan: { activateAfterLongPress: transformState ? 300 : 1 } }}
      renderOutside={(args) => (
        <>
          {[first, second].map(
            (press, index) =>
              press.isActive && (
                <PointReadout
                  key={index}
                  state={press.state}
                  labels={labels}
                  font={readoutFont}
                  color={palette[index + 1]}
                  background={readoutBackground}
                  width={width}
                  left={args.chartBounds.left + 2}
                  top={args.chartBounds.top + 2 + index * (readoutFont.getSize() * 1.4 + 8)}
                />
              ),
          )}
        </>
      )}
    >
      {(args) => (
        <>
          {children(args)}
          {[first, second].map(
            (press, index) =>
              press.isActive && (
                <Circle
                  key={index}
                  cx={press.state.x.position}
                  cy={press.state.y.primary.position}
                  r={7}
                  color={palette[index + 1]}
                />
              ),
          )}
        </>
      )}
    </CartesianChart>
  );
}

function PointReadout({
  state,
  labels,
  font,
  color,
  background,
  width,
  left,
  top,
}: {
  state: ChartPressState<typeof initialPress>;
  labels: string[];
  font: SkFont;
  color: string;
  background: string;
  width: number;
  left: number;
  top: number;
}) {
  const { matchedIndex } = state;
  const label = useDerivedValue(() => labels[matchedIndex.get()] ?? '');
  const metrics = font.getMetrics();
  return (
    <>
      <RoundedRect
        x={left}
        y={top}
        width={width}
        height={metrics.descent - metrics.ascent + 6}
        r={4}
        color={background}
      />
      <SkiaText x={left + 6} y={top - metrics.ascent + 3} text={label} font={font} color={color} />
    </>
  );
}
