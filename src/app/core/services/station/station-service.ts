import { inject, Service } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { CreateStationModel } from '../../../pages/station/create-station/create-station';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { SKIP_TOKEN } from '../../interceptors/skip-token';
import { StationModel } from '../../../pages/station/station-list/station-list';

@Service()
export class StationService {
  http = inject(HttpClient);

  private baseUrl = `${environment.API_BASE_URL}station`;

  createStation(station: CreateStationModel) {
    return this.http.post(`${this.baseUrl}/create`, station);
  }

  updateStation(stationId: number, station: StationUpdateModel) {
    return this.http.put(`${this.baseUrl}/${stationId}`, station);
  }

  getAllStations(orderHint: number, options: { anonymous?: boolean } = {}) {
    return this.http.get<StationResponse<StationModel[]>>(`${this.baseUrl}/${orderHint}`, {
      context: new HttpContext().set(SKIP_TOKEN, options.anonymous ?? false),
    });
  }

  deleteStation(id: number) {
    return this.http.delete(`${this.baseUrl}/${id}`);
  }

  getFare(fromStationId: number, toStationId?: number) {
    let params = new HttpParams().set(
      'fromStationId',
      fromStationId
    );

    if (toStationId !== undefined && toStationId !== null) {
      params = params.set('toStationId', toStationId);
    }

    return this.http.get<StationFareResponse[]>(
      `${this.baseUrl}/fare`,
      { params }
    );
  }
}

export interface StationResponse<T> {
  data: T;
  message: string | null;
}
export interface StationFareResponse {
  fromStation: string;
  toStation: string;
  distance: number;
  fare: number;
}

export interface StationUpdateModel {
  stationId: number;
  stationName: string;
  stationLocation: string;
  lat: number;
  long: number;
  isActive: boolean;
  insertAfter: number;
  distanceFromPreviousStation: number;
  distanceFromNextStation: number;
}