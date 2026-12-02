import type { ComponentProps } from 'react';
import { Circle } from 'react-native-skia';
import { CartesianChart, useChartPressState, useChartTransformState } from 'victory-native';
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
};

export function PanZoomChart({ palette: _palette, ...props }: GestureChartProps) {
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

export function PressTrackingChart({ children, palette, ...props }: GestureChartProps) {
  const first = useChartPressState(initialPress);
  const second = useChartPressState(initialPress);
  return (
    <CartesianChart
      {...props}
      yKeys={['primary']}
      chartPressState={[first.state, second.state]}
      chartPressConfig={{ pan: { activateAfterLongPress: 200, failOffsetY: [-10, 10] } }}
    >
      {(args) => (
        <>
          {children(args)}
          {first.isActive && (
            <Circle
              cx={first.state.x.position}
              cy={first.state.y.primary.position}
              r={7}
              color={palette[1]}
            />
          )}
          {second.isActive && (
            <Circle
              cx={second.state.x.position}
              cy={second.state.y.primary.position}
              r={7}
              color={palette[2]}
            />
          )}
        </>
      )}
    </CartesianChart>
  );
}
