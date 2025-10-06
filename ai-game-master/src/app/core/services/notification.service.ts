import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface Notification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info' | 'loading';
  duration?: number; // in milliseconds, 0 means persistent
  action?: {
    label: string;
    handler: () => void;
  };
  progress?: number; // 0-100 for loading notifications
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private notificationsSubject = new BehaviorSubject<Notification[]>([]);
  public readonly notifications$ = this.notificationsSubject.asObservable();

  private timeouts = new Map<string, any>();

  /**
   * Show a success notification
   */
  showSuccess(message: string, duration = 5000): string {
    return this.addNotification({
      message,
      type: 'success',
      duration
    });
  }

  /**
   * Show an error notification
   */
  showError(message: string, retryAction?: () => void): string {
    return this.addNotification({
      message,
      type: 'error',
      duration: 0, // Persistent until dismissed
      action: retryAction ? {
        label: 'Retry',
        handler: retryAction
      } : undefined
    });
  }

  /**
   * Show a warning notification
   */
  showWarning(message: string, duration = 7000): string {
    return this.addNotification({
      message,
      type: 'warning',
      duration
    });
  }

  /**
   * Show an info notification
   */
  showInfo(message: string, duration = 5000): string {
    return this.addNotification({
      message,
      type: 'info',
      duration
    });
  }

  /**
   * Show a loading notification with progress
   */
  showLoading(message: string, progress = 0): string {
    return this.addNotification({
      message,
      type: 'loading',
      duration: 0, // Persistent until updated or dismissed
      progress
    });
  }

  /**
   * Update a loading notification's progress
   */
  updateProgress(notificationId: string, progress: number, message?: string): void {
    const notifications = this.notificationsSubject.value;
    const notification = notifications.find(n => n.id === notificationId);
    
    if (notification && notification.type === 'loading') {
      notification.progress = Math.max(0, Math.min(100, progress));
      if (message) {
        notification.message = message;
      }
      this.notificationsSubject.next([...notifications]);
    }
  }

  /**
   * Complete a loading notification (convert to success)
   */
  completeLoading(notificationId: string, successMessage?: string): void {
    const notifications = this.notificationsSubject.value;
    const notificationIndex = notifications.findIndex(n => n.id === notificationId);
    
    if (notificationIndex !== -1) {
      const notification = notifications[notificationIndex];
      if (notification.type === 'loading') {
        // Replace loading notification with success
        notifications[notificationIndex] = {
          ...notification,
          message: successMessage || notification.message,
          type: 'success',
          duration: 3000,
          progress: undefined
        };
        
        this.notificationsSubject.next([...notifications]);
        this.scheduleRemoval(notification.id, 3000);
      }
    }
  }

  /**
   * Dismiss a notification
   */
  dismiss(notificationId: string): void {
    this.removeNotification(notificationId);
  }

  /**
   * Dismiss all notifications
   */
  dismissAll(): void {
    // Clear all timeouts
    this.timeouts.forEach(timeout => clearTimeout(timeout));
    this.timeouts.clear();
    
    this.notificationsSubject.next([]);
  }

  /**
   * Dismiss all notifications of a specific type
   */
  dismissByType(type: Notification['type']): void {
    const notifications = this.notificationsSubject.value;
    const toRemove = notifications.filter(n => n.type === type);
    
    toRemove.forEach(notification => {
      this.removeNotification(notification.id);
    });
  }

  private addNotification(notification: Omit<Notification, 'id'>): string {
    const id = this.generateId();
    const fullNotification: Notification = {
      ...notification,
      id
    };

    const currentNotifications = this.notificationsSubject.value;
    this.notificationsSubject.next([...currentNotifications, fullNotification]);

    // Schedule removal if duration is specified
    if (notification.duration && notification.duration > 0) {
      this.scheduleRemoval(id, notification.duration);
    }

    return id;
  }

  private removeNotification(id: string): void {
    // Clear timeout if exists
    const timeout = this.timeouts.get(id);
    if (timeout) {
      clearTimeout(timeout);
      this.timeouts.delete(id);
    }

    const currentNotifications = this.notificationsSubject.value;
    const filteredNotifications = currentNotifications.filter(n => n.id !== id);
    this.notificationsSubject.next(filteredNotifications);
  }

  private scheduleRemoval(id: string, duration: number): void {
    const timeout = setTimeout(() => {
      this.removeNotification(id);
    }, duration);
    
    this.timeouts.set(id, timeout);
  }

  private generateId(): string {
    return `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}