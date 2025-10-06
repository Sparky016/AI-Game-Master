import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { NotificationService, Notification } from '../../../core/services/notification.service';

@Component({
  selector: 'app-notification',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="notification-container" *ngIf="notifications.length > 0">
      <div 
        *ngFor="let notification of notifications; trackBy: trackNotification"
        class="notification"
        [class.success]="notification.type === 'success'"
        [class.error]="notification.type === 'error'"
        [class.warning]="notification.type === 'warning'"
        [class.info]="notification.type === 'info'"
        [class.loading]="notification.type === 'loading'"
        role="alert"
        [attr.aria-live]="notification.type === 'error' ? 'assertive' : 'polite'">
        
        <div class="notification-content">
          <div class="notification-icon">
            <span *ngIf="notification.type === 'success'">✓</span>
            <span *ngIf="notification.type === 'error'">⚠️</span>
            <span *ngIf="notification.type === 'warning'">⚠️</span>
            <span *ngIf="notification.type === 'info'">ℹ️</span>
            <div *ngIf="notification.type === 'loading'" class="loading-spinner"></div>
          </div>
          
          <div class="notification-message">
            <span>{{ notification.message }}</span>
            
            <!-- Progress bar for loading notifications -->
            <div *ngIf="notification.type === 'loading' && notification.progress !== undefined" 
                 class="progress-bar">
              <div class="progress-fill" 
                   [style.width.%]="notification.progress"></div>
            </div>
          </div>
          
          <div class="notification-actions">
            <!-- Action button -->
            <button *ngIf="notification.action" 
                    class="action-button"
                    (click)="handleAction(notification)"
                    [attr.aria-label]="notification.action.label">
              {{ notification.action.label }}
            </button>
            
            <!-- Dismiss button -->
            <button class="dismiss-button"
                    (click)="dismiss(notification.id)"
                    aria-label="Dismiss notification">
              ×
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .notification-container {
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 1000;
      max-width: 400px;
      pointer-events: none;
    }

    .notification {
      background: #333;
      border-radius: 8px;
      margin-bottom: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      border-left: 4px solid #666;
      pointer-events: auto;
      animation: slideIn 0.3s ease-out;
      transition: all 0.3s ease;
    }

    .notification:hover {
      transform: translateX(-4px);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
    }

    .notification.success {
      border-left-color: #4CAF50;
      background: linear-gradient(135deg, #2E7D32 0%, #1B5E20 100%);
    }

    .notification.error {
      border-left-color: #F44336;
      background: linear-gradient(135deg, #C62828 0%, #B71C1C 100%);
    }

    .notification.warning {
      border-left-color: #FF9800;
      background: linear-gradient(135deg, #F57C00 0%, #E65100 100%);
    }

    .notification.info {
      border-left-color: #2196F3;
      background: linear-gradient(135deg, #1976D2 0%, #0D47A1 100%);
    }

    .notification.loading {
      border-left-color: #9C27B0;
      background: linear-gradient(135deg, #7B1FA2 0%, #4A148C 100%);
    }

    .notification-content {
      display: flex;
      align-items: flex-start;
      padding: 16px;
      gap: 12px;
    }

    .notification-icon {
      flex-shrink: 0;
      font-size: 18px;
      margin-top: 2px;
    }

    .loading-spinner {
      width: 18px;
      height: 18px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top: 2px solid #fff;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    .notification-message {
      flex: 1;
      color: #fff;
      font-size: 14px;
      line-height: 1.4;
    }

    .progress-bar {
      width: 100%;
      height: 4px;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 2px;
      margin-top: 8px;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      background: #fff;
      border-radius: 2px;
      transition: width 0.3s ease;
    }

    .notification-actions {
      display: flex;
      gap: 8px;
      align-items: flex-start;
    }

    .action-button {
      background: rgba(255, 255, 255, 0.2);
      border: 1px solid rgba(255, 255, 255, 0.3);
      color: #fff;
      padding: 6px 12px;
      border-radius: 4px;
      font-size: 12px;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .action-button:hover {
      background: rgba(255, 255, 255, 0.3);
      border-color: rgba(255, 255, 255, 0.5);
    }

    .dismiss-button {
      background: none;
      border: none;
      color: rgba(255, 255, 255, 0.7);
      font-size: 20px;
      cursor: pointer;
      padding: 0;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      transition: all 0.2s ease;
    }

    .dismiss-button:hover {
      background: rgba(255, 255, 255, 0.2);
      color: #fff;
    }

    @keyframes slideIn {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    /* Responsive design */
    @media (max-width: 480px) {
      .notification-container {
        left: 20px;
        right: 20px;
        max-width: none;
      }
      
      .notification-content {
        padding: 12px;
      }
      
      .notification-message {
        font-size: 13px;
      }
    }
  `]
})
export class NotificationComponent implements OnInit, OnDestroy {
  notifications: Notification[] = [];
  private destroy$ = new Subject<void>();

  constructor(private notificationService: NotificationService) {}

  ngOnInit(): void {
    this.notificationService.notifications$
      .pipe(takeUntil(this.destroy$))
      .subscribe(notifications => {
        this.notifications = notifications;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  dismiss(notificationId: string): void {
    this.notificationService.dismiss(notificationId);
  }

  handleAction(notification: Notification): void {
    if (notification.action) {
      notification.action.handler();
      // Optionally dismiss the notification after action
      this.dismiss(notification.id);
    }
  }

  trackNotification(index: number, notification: Notification): string {
    return notification.id;
  }
}