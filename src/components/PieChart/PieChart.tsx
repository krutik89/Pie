import React, { useState, useEffect, useRef } from 'react';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import { ChevronDown } from 'react-feather';
import {
  Card,
  CardBody,
  Spinner,
  DropdownMenu,
  ActionListItem,
  DatePicker,
  useClickOutside,
} from '@faclon-labs/design-sdk';
import { PieChartUIConfig, DataEntry, WidgetEvent } from '../../iosense-sdk/types';
import './PieChart.css';

interface PieChartProps {
  config: PieChartUIConfig;
  data: DataEntry[];
  onEvent: (event: WidgetEvent) => void;
}

function getValue(key: string, config: PieChartUIConfig, data: DataEntry[]): string | number | null {
  const entry = data.find((d) => d.key === key);
  if (entry !== undefined) return entry.value;
  return getValueAtPath(config, key);
}

function getValueAtPath(obj: unknown, path: string): string | number | null {
  const result = path
    .replace(/\[(\d+)\]/g, '.$1')
    .split('.')
    .reduce<unknown>((acc, k) => (acc as Record<string, unknown>)?.[k], obj);
  return (result as string | number | null) ?? null;
}

export function PieChart({ config, data, onEvent }: PieChartProps) {
  const [activeChartIdx, setActiveChartIdx] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date } | null>(() => {
    const end = new Date();
    const start = new Date(end.getTime() - 86_400_000);
    return { start, end };
  });
  const selectorRef = useRef<HTMLDivElement>(null);

  useClickOutside(selectorRef as React.RefObject<HTMLElement>, () => setDropdownOpen(false));

  useEffect(() => {
    if (activeChartIdx >= config.charts.length) setActiveChartIdx(0);
  }, [config.charts.length, activeChartIdx]);

  function handleRangeChange(value: { start: Date; end: Date } | null) {
    setDateRange(value);
    if (value) {
      onEvent({
        type: 'TIME_CHANGE',
        payload: {
          startTime: String(value.start.getTime()),
          endTime: String(value.end.getTime()),
          periodicity: 'minute',
        },
      });
    }
  }

  const isLoading = data.length === 0;
  const { charts, style } = config;
  const safeIdx = Math.min(activeChartIdx, Math.max(0, charts.length - 1));
  const activeChart = charts[safeIdx];

  function selectChart(i: number) {
    setActiveChartIdx(i);
    setDropdownOpen(false);
    onEvent({ type: 'CHART_CHANGE', payload: { chartIndex: i } });
  }

  const seriesData = (activeChart?.series ?? []).map((s, i) => {
    const raw = getValue(`charts[${safeIdx}].series[${i}].dataSource`, config, data);
    return {
      name: s.label || s.dataSource,
      y: Number(raw) || 0,
      color: s.color || undefined,
    };
  });

  const options: Highcharts.Options = {
    chart: {
      type: 'pie',
      backgroundColor: 'transparent',
      style: {
        fontFamily: 'Noto Sans Variable, sans-serif',
        color: style.chart.fontColor || 'var(--text-default-primary)',
      },
      height: 260,
    },
    title: { text: undefined },
    tooltip: {
      pointFormat: '<b>{point.name}</b>: {point.y} ({point.percentage:.1f}%)',
    },
    legend: {
      enabled: style.legend.enabled,
      layout: style.legend.position === 'right' ? 'vertical' : 'horizontal',
      align: style.legend.position === 'right' ? 'right' : 'center',
      verticalAlign: style.legend.position === 'right' ? 'middle' : 'bottom',
      itemStyle: {
        fontWeight: style.chart.fontWeight || '400',
        fontSize: style.chart.fontSize ? `${style.chart.fontSize}px` : '12px',
        color: style.chart.fontColor || 'var(--text-default-primary)',
      },
    },
    plotOptions: {
      pie: {
        allowPointSelect: true,
        cursor: 'pointer',
        dataLabels: {
          enabled: true,
          format: '{point.name}: {point.percentage:.1f}%',
          style: {
            fontWeight: style.chart.fontWeight || '400',
            fontSize: style.chart.fontSize ? `${style.chart.fontSize}px` : '12px',
          },
        },
        showInLegend: style.legend.enabled,
      },
    },
    series: [{ type: 'pie', name: activeChart?.name || 'Value', data: seriesData }],
    credits: { enabled: false },
  };

  // Chart name header — plain text (1 chart) or dropdown trigger (2+ charts)
  const titleContent =
    charts.length <= 1 ? (
      <span className="HeadingSmallSemibold">{activeChart?.name || 'Pie Chart'}</span>
    ) : (
      <div ref={selectorRef} className="pie-chart__selector">
        <button
          className="pie-chart__selector-trigger"
          onClick={() => setDropdownOpen((o) => !o)}
        >
          <span className="HeadingSmallSemibold">
            {activeChart?.name || `Chart ${safeIdx + 1}`}
          </span>
          <ChevronDown
            size={16}
            className={`pie-chart__chevron${dropdownOpen ? ' pie-chart__chevron--open' : ''}`}
          />
        </button>
        {dropdownOpen && (
          <div className="pie-chart__dropdown">
            <DropdownMenu>
              {charts.map((c, i) => (
                <ActionListItem
                  id={c._id}
                  contentType="Item"
                  title={c.name || `Chart ${i + 1}`}
                  isSelected={i === safeIdx}
                  onClick={() => selectChart(i)}
                />
              ))}
            </DropdownMenu>
          </div>
        )}
      </div>
    );

  const chartBody = (
    <div className="pie-chart__body">
      {isLoading ? (
        <div className="pie-chart__loading">
          <Spinner size="Large" label="Loading…" labelPosition="Bottom" />
        </div>
      ) : (
        <HighchartsReact highcharts={Highcharts} options={options} />
      )}
    </div>
  );

  const datePicker = (
    <DatePicker
      mode="range"
      rangeValue={dateRange}
      onRangeChange={handleRangeChange}
      placeholder="Select range"
    />
  );

  if (!style.card.wrapInCard) {
    return (
      <div className="pie-chart pie-chart--bare">
        <div className="pie-chart__bare-header">
          {titleContent}
          <div className="pie-chart__date-picker">{datePicker}</div>
        </div>
        {chartBody}
      </div>
    );
  }

  return (
    <div className="pie-chart">
      <Card
        header={
          <div className="pie-chart__card-header">
            {titleContent}
            <div className="pie-chart__date-picker">{datePicker}</div>
          </div>
        }
        body={<CardBody>{chartBody}</CardBody>}
      />
    </div>
  );
}
