import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { Observable } from 'rxjs';

@Service()
export class PaymentService {
  private http = inject(HttpClient);
  private BASE_URL = `${environment.API_BASE_URL}payment`;

  getPaymentStatus(transactionId: string): Observable<PaymentStatus> {
    return this.http.get<PaymentStatus>(`${this.BASE_URL}/status/${transactionId}`);
  }
}

export interface PaymentStatus {
  success?: boolean;
  transactionId: string;
  status: string;
  amount: number;
  currency: string;
  paymentMethod?: string;
  pgTransactionId?: string;
  bankTransactionId?: string;
  paidAt?: string | Date | null;
}
