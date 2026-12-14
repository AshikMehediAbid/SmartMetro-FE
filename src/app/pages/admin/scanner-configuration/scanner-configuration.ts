import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { StationService } from '../../../core/services/station/station-service';
import { StationModel } from '../../station/station-list/station-list';
import { SelectMenu } from '../../../shared/widgets/select-menu/select-menu';
import { GATE_OPTIONS, toStationOptions } from '../../../shared/widgets/select-menu/select-options';

@Component({
  selector: 'app-scanner-configuration',
  imports: [FormsModule, SelectMenu],
  templateUrl: './scanner-configuration.html',
  styleUrl: './scanner-configuration.css',
})
export class ScannerConfiguration {
  private readonly router = inject(Router);
  private readonly stationService = inject(StationService);

  stations = signal<StationModel[]>([]);
  stationOptions = computed(() => toStationOptions(this.stations()));
  readonly gateOptions = GATE_OPTIONS;
  selectedStationId: number | null = null;
  selectedGate: 'Entry' | 'Exit' | null = null;
  configurationMessage = '';

  ngOnInit(): void {
    // The scanner setup page works without a login.
    this.stationService.getAllStations(1, { anonymous: true }).subscribe({
      next: (response) => {
        this.stations.set(response.data ?? []);
      },
      error: (error: unknown) => {
        console.error('Failed to load stations', error);
        this.configurationMessage = 'Failed to load stations.';
      },
    });
  }

  configureScanner(): void {
    if (this.selectedStationId === null || this.selectedGate === null) {
      this.configurationMessage = 'Select a station and gate to continue.';
      return;
    }

    this.router.navigate(['/qr-scanner'], {
      queryParams: {
        stationId: this.selectedStationId,
        stationName: this.stations().find((station) => station.stationId === this.selectedStationId)?.stationName,
        gate: this.selectedGate,
      },
    });
  }
}
