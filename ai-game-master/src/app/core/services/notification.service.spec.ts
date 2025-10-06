import { TestBed } from '@angular/core/testing';
import { NotificationService, Notification } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NotificationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('showSuccess', () => {
    it('should add success notification', () => {
      const id = service.showSuccess('Success message');

      service.notifications$.subscribe(notifications => {
        expect(notifications.length).toBe(1);
        expect(notifications[0].id).toBe(id);
        expect(notifications[0].message).toBe('Success message');
        expect(notifications[0].type).toBe('success');
        expect(notifications[0].duration).toBe(5000);
      });
    });

    it('should auto-remove success notification after duration', (done) => {
      service.showSuccess('Success message', 100); // Short duration for testing

      let notificationCount = 0;
      service.notifications$.subscribe(notifications => {
        notificationCount++;
        if (notificationCount === 1) {
          expect(notifications.length).toBe(1);
        } else if (notificationCount === 2) {
          expect(notifications.length).toBe(0);
          done();
        }
      });
    });
  });

  describe('showError', () => {
    it('should add error notification with retry action', () => {
      const retryAction = jasmine.createSpy('retryAction');
      const id = service.showError('Error message', retryAction);

      service.notifications$.subscribe(notifications => {
        expect(notifications.length).toBe(1);
        expect(notifications[0].id).toBe(id);
        expect(notifications[0].message).toBe('Error message');
        expect(notifications[0].type).toBe('error');
        expect(notifications[0].duration).toBe(0); // Persistent
        expect(notifications[0].action?.label).toBe('Retry');
        expect(notifications[0].action?.handler).toBe(retryAction);
      });
    });

    it('should add error notification without retry action', () => {
      const id = service.showError('Error message');

      service.notifications$.subscribe(notifications => {
        expect(notifications.length).toBe(1);
        expect(notifications[0].action).toBeUndefined();
      });
    });
  });

  describe('showWarning', () => {
    it('should add warning notification', () => {
      const id = service.showWarning('Warning message');

      service.notifications$.subscribe(notifications => {
        expect(notifications.length).toBe(1);
        expect(notifications[0].message).toBe('Warning message');
        expect(notifications[0].type).toBe('warning');
        expect(notifications[0].duration).toBe(7000);
      });
    });
  });

  describe('showInfo', () => {
    it('should add info notification', () => {
      const id = service.showInfo('Info message');

      service.notifications$.subscribe(notifications => {
        expect(notifications.length).toBe(1);
        expect(notifications[0].message).toBe('Info message');
        expect(notifications[0].type).toBe('info');
        expect(notifications[0].duration).toBe(5000);
      });
    });
  });

  describe('showLoading', () => {
    it('should add loading notification', () => {
      const id = service.showLoading('Loading message', 50);

      service.notifications$.subscribe(notifications => {
        expect(notifications.length).toBe(1);
        expect(notifications[0].message).toBe('Loading message');
        expect(notifications[0].type).toBe('loading');
        expect(notifications[0].duration).toBe(0); // Persistent
        expect(notifications[0].progress).toBe(50);
      });
    });
  });

  describe('updateProgress', () => {
    it('should update loading notification progress', () => {
      const id = service.showLoading('Loading...', 0);
      service.updateProgress(id, 75, 'Almost done...');

      service.notifications$.subscribe(notifications => {
        expect(notifications[0].progress).toBe(75);
        expect(notifications[0].message).toBe('Almost done...');
      });
    });

    it('should clamp progress between 0 and 100', () => {
      const id = service.showLoading('Loading...', 0);
      service.updateProgress(id, 150); // Over 100

      service.notifications$.subscribe(notifications => {
        expect(notifications[0].progress).toBe(100);
      });

      service.updateProgress(id, -10); // Under 0
      service.notifications$.subscribe(notifications => {
        expect(notifications[0].progress).toBe(0);
      });
    });

    it('should not update non-loading notifications', () => {
      const id = service.showSuccess('Success');
      service.updateProgress(id, 50);

      service.notifications$.subscribe(notifications => {
        expect(notifications[0].progress).toBeUndefined();
      });
    });
  });

  describe('completeLoading', () => {
    it('should convert loading notification to success', () => {
      const id = service.showLoading('Loading...');
      service.completeLoading(id, 'Completed!');

      service.notifications$.subscribe(notifications => {
        expect(notifications[0].message).toBe('Completed!');
        expect(notifications[0].type).toBe('success');
        expect(notifications[0].duration).toBe(3000);
        expect(notifications[0].progress).toBeUndefined();
      });
    });

    it('should not affect non-loading notifications', () => {
      const id = service.showSuccess('Success');
      service.completeLoading(id, 'Should not change');

      service.notifications$.subscribe(notifications => {
        expect(notifications[0].message).toBe('Success');
        expect(notifications[0].type).toBe('success');
      });
    });
  });

  describe('dismiss', () => {
    it('should remove notification by ID', () => {
      const id = service.showSuccess('Success');
      service.dismiss(id);

      service.notifications$.subscribe(notifications => {
        expect(notifications.length).toBe(0);
      });
    });
  });

  describe('dismissAll', () => {
    it('should remove all notifications', () => {
      service.showSuccess('Success 1');
      service.showError('Error 1');
      service.showWarning('Warning 1');

      service.dismissAll();

      service.notifications$.subscribe(notifications => {
        expect(notifications.length).toBe(0);
      });
    });
  });

  describe('dismissByType', () => {
    it('should remove notifications of specific type', () => {
      service.showSuccess('Success 1');
      service.showError('Error 1');
      service.showError('Error 2');
      service.showWarning('Warning 1');

      service.dismissByType('error');

      service.notifications$.subscribe(notifications => {
        expect(notifications.length).toBe(2);
        expect(notifications.every(n => n.type !== 'error')).toBe(true);
      });
    });
  });
});