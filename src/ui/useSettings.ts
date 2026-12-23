import { useEffect, useState } from 'react';
import {
  getSettings,
  mergeSettings,
  type Settings,
  updateSettings,
  watchSettings,
} from '../store/settings';

export function useSettings(): [Settings | undefined, (s: Settings) => void] {
  const [settings, setSettings] = useState<Settings>();
  // Follows storage, so a page never saves a stale copy over changes made elsewhere.
  useEffect(() => {
    void getSettings().then(setSettings);
    return watchSettings(setSettings);
  }, []);
  const update = (s: Settings) => {
    const base = settings;
    setSettings(s);
    void updateSettings((latest) => (base ? mergeSettings(base, s, latest) : s)).catch((e) => {
      console.warn('[ghostify] settings were not saved', e);
      void getSettings().then(setSettings);
    });
  };
  return [settings, update];
}
