import { ChangeDetectorRef, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ZXingScannerModule } from '@zxing/ngx-scanner';
import { BarcodeFormat } from '@zxing/library';
import { finalize } from 'rxjs';
import { StationService } from '../../../core/services/station/station-service';
import { TicketService } from '../../../core/services/ticket/ticket-service';
import { StationModel } from '../../station/station-list/station-list';
import { SelectMenu } from '../../../shared/widgets/select-menu/select-menu';
import { GATE_OPTIONS, toStationOptions } from '../../../shared/widgets/select-menu/select-options';

@Component({
  selector: 'app-qr-scanner',
  imports: [FormsModule, ZXingScannerModule, SelectMenu],
  templateUrl: './qr-scanner.html',
  styleUrl: './qr-scanner.css',
})
export class QrScanner {
  private readonly ticketService = inject(TicketService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly stationService = inject(StationService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  readonly BarcodeFormat = BarcodeFormat;

  scannerEnabled = true;
  scannerMessage = '';
  scannerMessageType: 'success' | 'error' | 'info' = 'info';
  selectedStationId: number | null = null;
  selectedStationName = 'Not selected';
  selectedGate: 'Entry' | 'Exit' | null = null;

  stations = signal<StationModel[]>([]);
  stationOptions = computed(() => toStationOptions(this.stations()));
  readonly gateOptions = GATE_OPTIONS;
  isConfiguring = false;
  draftStationId: number | null = null;
  draftGate: 'Entry' | 'Exit' | null = null;
  configurationError = '';

  readonly videoConstraints: MediaTrackConstraints = {
    facingMode: { ideal: 'environment' },
    width: { ideal: 640 },
    height: { ideal: 480 },
  };

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const stationId = Number(params['stationId']);
      const gate = params['gate'];

      this.selectedStationId = Number.isInteger(stationId) && stationId > 0 ? stationId : null;
      this.selectedStationName = params['stationName'] || 'Not selected';
      this.selectedGate = gate === 'Entry' || gate === 'Exit' ? gate : null;
      this.changeDetector.markForCheck();
    });

  }

  openConfiguration(): void {
    this.isConfiguring = true;
    this.draftStationId = this.selectedStationId;
    this.draftGate = this.selectedGate;
    this.configurationError = '';

    if (this.stations().length === 0) {
      this.loadStations();
    }
  }

  cancelConfiguration(): void {
    this.isConfiguring = false;
  }

  applyConfiguration(): void {
    const station = this.stations().find((item) => item.stationId === this.draftStationId);

    if (!station || this.draftGate === null) {
      this.configurationError = 'Select a station and gate to continue.';
      return;
    }

    this.isConfiguring = false;
    this.setScannerMessage('', 'info');

    // Keep the URL as the source of truth, so a refresh keeps the new configuration.
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        stationId: station.stationId,
        stationName: station.stationName,
        gate: this.draftGate,
      },
      replaceUrl: true,
      scroll: 'manual',
    });
  }

  onScanSuccess(result: string): void {
    if (!this.scannerEnabled || this.isConfiguring) {
      return;
    }

    if (this.selectedStationId === null || this.selectedGate === null) {
      this.setScannerMessage('Scanner configuration is missing. Return to select a station and gate.', 'error');
      return;
    }

    console.log('QR Data:', result);
    this.scannerEnabled = false;
    this.setScannerMessage('Sending scanned ticket...', 'info');

    this.ticketService.sendScannedQrData(result, this.selectedStationId, this.selectedGate).pipe(
      finalize(() => {
        setTimeout(() => {
          this.scannerEnabled = true;
          this.changeDetector.markForCheck();
        });
      })
    ).subscribe({
      next: (response: unknown) => {
        this.setScannerMessage(this.getResponseMessage(response, 'Ticket QR code sent successfully.'), 'success');
      },
      error: (error: unknown) => {
        console.error('Failed to send scanned QR data', error);
        this.setScannerMessage(this.getResponseMessage(error, 'Failed to send ticket QR code.'), 'error');
      },
    });
  }

  onScanError(error: Error): void {
    console.error('Scanner error:', error);
  }

  onPermissionResponse(hasPermission: boolean): void {
    if (!hasPermission) {
      this.setScannerMessage('Camera permission is required to scan a ticket.', 'error');
    }
  }

  private loadStations(): void {
    // The scanner pages work without a login.
    this.stationService.getAllStations(1, { anonymous: true }).subscribe({
      next: (response) => {
        this.stations.set(response.data ?? []);
      },
      error: (error: unknown) => {
        console.error('Failed to load stations', error);
        this.configurationError = 'Failed to load stations.';
        this.changeDetector.markForCheck();
      },
    });
  }

  private setScannerMessage(message: string, type: 'success' | 'error' | 'info'): void {
    this.scannerMessage = message;
    this.scannerMessageType = type;
    this.changeDetector.markForCheck();
  }

  private getResponseMessage(response: unknown, fallback: string): string {
    if (!response || typeof response !== 'object') {
      return fallback;
    }

    const body = response as { message?: unknown; error?: { message?: unknown } | string };
    const message = typeof body.error === 'object'
      ? body.error?.message
      : typeof body.error === 'string'
        ? body.error
        : body.message;
    return typeof message === 'string' && message.trim() ? message : fallback;
  }

}
