export interface DataEntry {
  key: string;
  value: string | number | null;
}

export interface PieSeriesConfig {
  _id: string;
  label: string;
  dataSource: string; // bindable — user types {{topic}}
  unit: string;
  color: string;
}

export interface PieChartGroup {
  _id: string;
  name: string;
  series: PieSeriesConfig[];
}

export interface PieChartUIConfig {
  charts: PieChartGroup[];
  style: {
    card: { wrapInCard: boolean; bg: string };
    chart: { fontSize: string; fontColor: string; fontWeight: string };
    legend: { enabled: boolean; position: 'bottom' | 'right' };
  };
}

export interface Duration {
  id: string;
  label?: string;
  x?: number;
  xPeriod: string; // "minute" | "hour" | "day" | "week" | "month" | "year"
}

export interface TimeConfig {
  timezone: string;
  type: 'local' | 'fixed' | string;
  startTime: number | null;
  endTime: number | null;
  defaultDuration: string;
  allDurations: Duration[];
  defaultPeriodicity: 'minute' | 'hourly' | 'daily' | 'weekly' | 'monthly';
}

export interface PieChartEnvelope {
  _id: string;
  type: 'PieChart';
  general: { title: string };
  timeConfig?: TimeConfig;
  uiConfig: PieChartUIConfig;
  dynamicBindingPathList: Array<{ key: string; topic: string }>;
}

export type WidgetEvent =
  | { type: 'TIME_CHANGE'; payload: { startTime: string; endTime: string; periodicity: string } }
  | { type: 'CHART_CHANGE'; payload: { chartIndex: number } }
  | { type: 'FILTER_CHANGE'; payload: Record<string, unknown> };
