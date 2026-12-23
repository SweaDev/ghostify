import { useEffect, useState } from 'react';
import type { Site } from '../sites/model';
import { getSites, sitesItem } from '../sites/registry';

/** The sites, following changes made anywhere (undefined while they load). */
export function useSites(): Site[] | undefined {
  const [sites, setSites] = useState<Site[]>();
  useEffect(() => {
    void getSites().then(setSites);
    return sitesItem.watch((v) => setSites(v));
  }, []);
  return sites;
}
