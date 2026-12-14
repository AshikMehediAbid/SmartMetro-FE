import type { StationModel } from '../../../pages/station/station-list/station-list';

export interface SelectOption<T = unknown> {
  value: T;
  label: string;
}

export const GATE_OPTIONS: SelectOption<'Entry' | 'Exit'>[] = [
  { value: 'Entry', label: 'Entry' },
  { value: 'Exit', label: 'Exit' },
];

export function toStationOptions(stations: StationModel[]): SelectOption<number>[] {
  return stations.map((station) => ({ value: station.stationId, label: station.stationName }));
}
