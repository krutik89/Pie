import { useState, useEffect } from 'react';
import { PieChart } from './components/PieChart/PieChart';
import { PieChartConfiguration } from './components/PieChartConfiguration/PieChartConfiguration';
import { PieChartEnvelope, DataEntry, WidgetEvent } from './iosense-sdk/types';
import { validateSSOToken } from './iosense-sdk/api';
import { resolve } from './iosense-sdk/mini-engine';
import '@faclon-labs/design-sdk/styles.css';
import './App.css';

export default function App() {
  const [envelope, setEnvelope] = useState<PieChartEnvelope | undefined>(undefined);
  const [data, setData] = useState<DataEntry[]>([]);
  const [auth, setAuth] = useState<string>(localStorage.getItem('bearer_token') ?? '');
  const [timeOverride, setTimeOverride] = useState<{ startTime: number; endTime: number } | undefined>(undefined);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ssoToken = params.get('token');
    if (ssoToken && !auth) {
      validateSSOToken(ssoToken)
        .then((jwt) => {
          if (jwt) {
            localStorage.setItem('bearer_token', jwt);
            setAuth(jwt);
            const url = new URL(window.location.href);
            url.searchParams.delete('token');
            window.history.replaceState({}, '', url.toString());
          }
        })
        .catch(console.error);
    }
  }, []);

  useEffect(() => {
    if (!envelope || !auth) return;
    console.log('[App] resolving envelope:', envelope.dynamicBindingPathList, 'override:', timeOverride);
    resolve(envelope, { authentication: auth, override: timeOverride }).then(({ data: resolved }) => {
      console.log('[App] resolved data:', resolved);
      setData(resolved);
    });
  }, [envelope, auth, timeOverride]);

  function handleEvent(event: WidgetEvent) {
    console.log('[Widget Event]', event);
    if (event.type === 'TIME_CHANGE') {
      setTimeOverride({
        startTime: Number(event.payload.startTime),
        endTime: Number(event.payload.endTime),
      });
    }
  }

  const defaultConfig = envelope?.uiConfig ?? {
    charts: [],
    style: {
      card: { wrapInCard: true, bg: '' },
      chart: { fontSize: '12', fontColor: '', fontWeight: '400' },
      legend: { enabled: true, position: 'bottom' as const },
    },
  };

  return (
    <div className="app">
      <div className="app__config">
        <PieChartConfiguration envelope={envelope} authentication={auth} onChange={setEnvelope} />
      </div>
      <div className="app__widget">
        {envelope ? (
          <PieChart config={defaultConfig} data={data} onEvent={handleEvent} />
        ) : (
          <div className="app__empty">
            <p className="BodyMediumRegular">Add slices to a chart in the config panel to preview.</p>
          </div>
        )}
      </div>
    </div>
  );
}
