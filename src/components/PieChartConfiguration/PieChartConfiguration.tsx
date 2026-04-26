import React, { useState, useEffect } from 'react';
import {
  Tabs,
  TabItem,
  Accordion,
  AccordionItem,
  TextInput,
  Switch,
  Button,
  IconButton,
  SelectInput,
  DropdownMenu,
  ActionListItem,
  Divider,
} from '@faclon-labs/design-sdk';
import {
  PieChartEnvelope,
  PieChartUIConfig,
  PieChartGroup,
  PieSeriesConfig,
} from '../../iosense-sdk/types';
import './PieChartConfiguration.css';

interface PieChartConfigurationProps {
  envelope: PieChartEnvelope | undefined;
  authentication?: string;
  onChange: (envelope: PieChartEnvelope) => void;
}

const VARIABLE_REGEX = /^\{\{(.+)\}\}$/;

function buildDynamicBindingPathList(
  uiConfig: PieChartUIConfig,
): Array<{ key: string; topic: string }> {
  const paths: Array<{ key: string; topic: string }> = [];
  function walk(obj: unknown, path: string): void {
    if (obj === null || obj === undefined) return;
    if (typeof obj === 'string') {
      const match = VARIABLE_REGEX.exec(obj.trim());
      if (match) paths.push({ key: path, topic: match[1] });
      return;
    }
    if (Array.isArray(obj)) {
      obj.forEach((item, index) => walk(item, `${path}[${index}]`));
      return;
    }
    if (typeof obj === 'object') {
      Object.entries(obj as Record<string, unknown>).forEach(([key, val]) =>
        walk(val, path ? `${path}.${key}` : key),
      );
    }
  }
  walk(uiConfig, '');
  return paths;
}

function newSeries(): PieSeriesConfig {
  return { _id: `series_${Date.now()}_${Math.random().toString(36).slice(2)}`, label: '', dataSource: '', unit: '', color: '' };
}

function newChart(): PieChartGroup {
  return { _id: `chart_${Date.now()}_${Math.random().toString(36).slice(2)}`, name: '', series: [] };
}

export function PieChartConfiguration({ envelope, onChange }: PieChartConfigurationProps) {
  const [activeTab, setActiveTab] = useState<'Data' | 'Style'>('Data');

  const [charts, setCharts] = useState<PieChartGroup[]>(() =>
    envelope?.uiConfig?.charts ?? [newChart()],
  );
  const [wrapInCard, setWrapInCard] = useState(envelope?.uiConfig?.style?.card?.wrapInCard ?? true);
  const [fontSize, setFontSize] = useState(envelope?.uiConfig?.style?.chart?.fontSize ?? '12');
  const [fontColor, setFontColor] = useState(envelope?.uiConfig?.style?.chart?.fontColor ?? '');
  const [legendEnabled, setLegendEnabled] = useState(envelope?.uiConfig?.style?.legend?.enabled ?? true);
  const [legendPosition, setLegendPosition] = useState<'bottom' | 'right'>(
    envelope?.uiConfig?.style?.legend?.position ?? 'bottom',
  );

  useEffect(() => {
    if (!envelope) return;
    setCharts(envelope.uiConfig?.charts ?? [newChart()]);
    setWrapInCard(envelope.uiConfig?.style?.card?.wrapInCard ?? true);
    setFontSize(envelope.uiConfig?.style?.chart?.fontSize ?? '12');
    setFontColor(envelope.uiConfig?.style?.chart?.fontColor ?? '');
    setLegendEnabled(envelope.uiConfig?.style?.legend?.enabled ?? true);
    setLegendPosition(envelope.uiConfig?.style?.legend?.position ?? 'bottom');
  }, [envelope]);

  function buildStyle(overrides?: Partial<{
    wrapInCard: boolean; fontSize: string; fontColor: string;
    legendEnabled: boolean; legendPosition: 'bottom' | 'right';
  }>): PieChartUIConfig['style'] {
    return {
      card: { wrapInCard: overrides?.wrapInCard ?? wrapInCard, bg: envelope?.uiConfig?.style?.card?.bg ?? '' },
      chart: { fontSize: overrides?.fontSize ?? fontSize, fontColor: overrides?.fontColor ?? fontColor, fontWeight: '400' },
      legend: { enabled: overrides?.legendEnabled ?? legendEnabled, position: overrides?.legendPosition ?? legendPosition },
    };
  }

  function emit(updatedCharts: PieChartGroup[], updatedStyle: PieChartUIConfig['style']) {
    const uiConfig: PieChartUIConfig = { charts: updatedCharts, style: updatedStyle };
    const next: PieChartEnvelope = {
      _id: envelope?._id ?? `pie_${Date.now()}`,
      type: 'PieChart',
      general: envelope?.general ?? { title: 'Pie Chart' },
      timeConfig: envelope?.timeConfig,
      uiConfig,
      dynamicBindingPathList: buildDynamicBindingPathList(uiConfig),
    };
    console.log('[PieChartConfiguration] envelope', next);
    onChange(next);
  }

  // ── chart-level mutations ──────────────────────────────────────────────────

  function updateChartName(chartIdx: number, name: string) {
    const next = charts.map((c, i) => (i === chartIdx ? { ...c, name } : c));
    setCharts(next);
    emit(next, buildStyle());
  }

  function addChart() {
    const next = [...charts, newChart()];
    setCharts(next);
    emit(next, buildStyle());
  }

  function removeChart(chartIdx: number) {
    const next = charts.filter((_, i) => i !== chartIdx);
    setCharts(next);
    emit(next, buildStyle());
  }

  // ── series-level mutations ─────────────────────────────────────────────────

  function updateSeries(chartIdx: number, seriesIdx: number, field: keyof PieSeriesConfig, value: string) {
    const next = charts.map((c, ci) =>
      ci === chartIdx
        ? { ...c, series: c.series.map((s, si) => (si === seriesIdx ? { ...s, [field]: value } : s)) }
        : c,
    );
    setCharts(next);
    emit(next, buildStyle());
  }

  function addSeries(chartIdx: number) {
    const next = charts.map((c, ci) =>
      ci === chartIdx ? { ...c, series: [...c.series, newSeries()] } : c,
    );
    setCharts(next);
    emit(next, buildStyle());
  }

  function removeSeries(chartIdx: number, seriesIdx: number) {
    const next = charts.map((c, ci) =>
      ci === chartIdx ? { ...c, series: c.series.filter((_, si) => si !== seriesIdx) } : c,
    );
    setCharts(next);
    emit(next, buildStyle());
  }

  // ── style mutations ────────────────────────────────────────────────────────

  function handleStyleChange(overrides: Parameters<typeof buildStyle>[0]) {
    if (overrides?.wrapInCard !== undefined) setWrapInCard(overrides.wrapInCard);
    if (overrides?.fontSize !== undefined) setFontSize(overrides.fontSize);
    if (overrides?.fontColor !== undefined) setFontColor(overrides.fontColor);
    if (overrides?.legendEnabled !== undefined) setLegendEnabled(overrides.legendEnabled);
    if (overrides?.legendPosition !== undefined) setLegendPosition(overrides.legendPosition);
    emit(charts, buildStyle(overrides));
  }

  return (
    <div className="pie-config">
      <div className="pie-config__tabs">
        <Tabs variant="Bordered" isFullWidth>
          <TabItem label="Data" isSelected={activeTab === 'Data'} onClick={() => setActiveTab('Data')} />
          <TabItem label="Style" isSelected={activeTab === 'Style'} onClick={() => setActiveTab('Style')} />
        </Tabs>
      </div>

      {activeTab === 'Data' && (
        <div className="pie-config__panel">
          <Accordion mode="multiple" defaultExpandedKeys={charts.map((c) => c._id)}>
            {charts.map((chart, chartIdx) => (
              <AccordionItem
                key={chart._id}
                title={chart.name || `Chart ${chartIdx + 1}`}
                value={chart._id}
              >
                <div className="pie-config__section">
                  {/* Chart name */}
                  <TextInput
                    label="Chart Name"
                    value={chart.name}
                    placeholder="e.g. Energy Overview"
                    onChange={({ value }) => updateChartName(chartIdx, value)}
                  />

                  <Divider />

                  {/* Slices */}
                  {chart.series.map((s, seriesIdx) => (
                    <div key={s._id} className="pie-config__series-row">
                      <div className="pie-config__series-header">
                        <span className="BodySmallSemibold">Slice {seriesIdx + 1}</span>
                        <IconButton
                          icon="trash"
                          variant="Tertiary"
                          color="Negative"
                          size="XSmall"
                          onClick={() => removeSeries(chartIdx, seriesIdx)}
                        />
                      </div>
                      <TextInput
                        label="Label"
                        value={s.label}
                        placeholder="e.g. Line A"
                        onChange={({ value }) => updateSeries(chartIdx, seriesIdx, 'label', value)}
                      />
                      <TextInput
                        label="Data Source"
                        value={s.dataSource}
                        placeholder="e.g. {{iosense/plant1/energy/.../lastdp}}"
                        onChange={({ value }) => updateSeries(chartIdx, seriesIdx, 'dataSource', value)}
                      />
                      <TextInput
                        label="Unit"
                        value={s.unit}
                        placeholder="e.g. kWh"
                        onChange={({ value }) => updateSeries(chartIdx, seriesIdx, 'unit', value)}
                      />
                      <TextInput
                        label="Color (hex)"
                        value={s.color}
                        placeholder="e.g. #4A90E2"
                        onChange={({ value }) => updateSeries(chartIdx, seriesIdx, 'color', value)}
                      />
                    </div>
                  ))}

                  <div className="pie-config__row-actions">
                    <Button
                      label="Add Slice"
                      variant="Secondary"
                      size="Small"
                      onClick={() => addSeries(chartIdx)}
                    />
                    {charts.length > 1 && (
                      <Button
                        label="Remove Chart"
                        variant="Tertiary"
                        color="Negative"
                        size="Small"
                        onClick={() => removeChart(chartIdx)}
                      />
                    )}
                  </div>
                </div>
              </AccordionItem>
            ))}
          </Accordion>

          <div className="pie-config__add-chart-row">
            <Button label="Add Chart" variant="Secondary" size="Small" onClick={addChart} />
          </div>
        </div>
      )}

      {activeTab === 'Style' && (
        <div className="pie-config__panel">
          <Accordion mode="multiple" defaultExpandedKeys={['card', 'legend', 'chart']}>
            <AccordionItem title="Card" value="card">
              <div className="pie-config__section">
                <Switch
                  label="Wrap in Card"
                  isChecked={wrapInCard}
                  onChange={({ checked }) => handleStyleChange({ wrapInCard: checked })}
                />
              </div>
            </AccordionItem>

            <AccordionItem title="Legend" value="legend">
              <div className="pie-config__section">
                <Switch
                  label="Show Legend"
                  isChecked={legendEnabled}
                  onChange={({ checked }) => handleStyleChange({ legendEnabled: checked })}
                />
                <SelectInput
                  label="Legend Position"
                  value={legendPosition === 'bottom' ? 'Bottom' : 'Right'}
                >
                  <DropdownMenu>
                    <ActionListItem
                      contentType="Item"
                      title="Bottom"
                      isSelected={legendPosition === 'bottom'}
                      onClick={() => handleStyleChange({ legendPosition: 'bottom' })}
                    />
                    <ActionListItem
                      contentType="Item"
                      title="Right"
                      isSelected={legendPosition === 'right'}
                      onClick={() => handleStyleChange({ legendPosition: 'right' })}
                    />
                  </DropdownMenu>
                </SelectInput>
              </div>
            </AccordionItem>

            <AccordionItem title="Chart" value="chart">
              <div className="pie-config__section">
                <TextInput
                  label="Font Size (px)"
                  value={fontSize}
                  type="number"
                  onChange={({ value }) => handleStyleChange({ fontSize: value })}
                />
                <TextInput
                  label="Font Color"
                  value={fontColor}
                  placeholder="e.g. #333333"
                  onChange={({ value }) => handleStyleChange({ fontColor: value })}
                />
              </div>
            </AccordionItem>
          </Accordion>
        </div>
      )}
    </div>
  );
}
