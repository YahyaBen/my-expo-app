import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { matchFont } from 'react-native-skia';
import { Line, useChartTransformState } from 'victory-native';
import { PageFrame, UniversalText } from '@components/ui';
import { spacing } from '@/constants/layout';
import { useThemeColors } from '@/hooks/use-theme';
import { defaultDataOptions, generateChartData } from './chart-model';
import { PressTrackingChart } from './gesture-charts';

const samples = generateChartData({ ...defaultDataOptions, pointCount: 36 });

export default function InteractiveChartScreen() {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const font = useMemo(() => matchFont({ fontSize: 12 * fontScale }), [fontScale]);
  const { state } = useChartTransformState();
  const lineColor = colors.tint ?? '#0369A1';
  const axes = { font, tickCount: 5, labelColor: colors.text, lineColor: colors.border };
  const title = t('charts.interactiveTitle');
  return (
    <PageFrame
      title={title}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/charts'))}
    >
      <View
        style={{
          flex: 1,
          paddingTop: spacing.md,
          paddingHorizontal: spacing.lg + Math.max(insets.left, insets.right),
          paddingBottom: spacing.md + insets.bottom,
          gap: spacing.md,
        }}
      >
        <UniversalText variant="caption" tone="muted">
          {t('charts.interactiveHint')}
        </UniversalText>
        <View
          style={{ flex: 1 }}
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('charts.accessibility', {
            chart: title,
            count: samples.length,
            latest: samples[samples.length - 1].primary,
            min: Math.min(...samples.map((s) => s.primary)),
            max: Math.max(...samples.map((s) => s.primary)),
          })}
          testID="interactive-chart-plot"
        >
          <PressTrackingChart
            data={samples}
            xKey="x"
            transformState={state}
            palette={[lineColor, colors.info ?? lineColor, colors.success ?? lineColor]}
            locale={i18n.resolvedLanguage ?? 'en'}
            readoutFont={font}
            readoutBackground={colors.surface ?? colors.background ?? '#FFFFFF'}
            padding={12}
            domainPadding={{ left: 8, right: 8, top: 16, bottom: 16 }}
            xAxis={{ ...axes, title: { text: t('charts.sample') } }}
            yAxis={[{ ...axes, title: { text: t('charts.value') } }]}
          >
            {({ points }) => <Line points={points.primary} color={lineColor} strokeWidth={3} />}
          </PressTrackingChart>
        </View>
      </View>
    </PageFrame>
  );
}
