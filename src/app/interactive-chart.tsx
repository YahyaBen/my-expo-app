export default function InteractiveChartRoute() {
  const InteractiveChartScreen: typeof import('@/features/charts/interactive-chart-screen').default =
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Load Victory only when the chart page opens.
    require('@/features/charts/interactive-chart-screen').default;
  return <InteractiveChartScreen />;
}
