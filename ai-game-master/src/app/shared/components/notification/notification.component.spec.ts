import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { NotificationComponent } from './notification.component';
import { NotificationService, Notification } from '../../../core/services/notification.service';

describe('NotificationComponent', () => {
  let component: NotificationComponent;
  let fixture: ComponentFixture<NotificationComponent>;
  let notificationService: jasmine.SpyObj<NotificationService>;
  let notificationsSubject: BehaviorSubject<Notification[]>;

  beforeEach(async () => {
    notificationsSubject = new BehaviorSubject<Notification[]>([]);
    const notificationServiceSpy = jasmine.createSpyObj('NotificationService', ['dismiss'], {
      notifications$: notificationsSubject.asObservable()
    });

    await TestBed.configureTestingModule({
      imports: [NotificationComponent],
      providers: [
        { provide: NotificationService, useValue: notificationServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(NotificationComponent);
    component = fixture.componentInstance;
    notificationService = TestBed.inject(NotificationService) as jasmine.SpyObj<NotificationService>;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display notifications', () => {
    const testNotifications: Notification[] = [
      {
        id: '1',
        message: 'Success message',
        type: 'success'
      },
      {
        id: '2',
        message: 'Error message',
        type: 'error'
      }
    ];

    notificationsSubject.next(testNotifications);
    fixture.detectChanges();

    const notificationElements = fixture.nativeElement.querySelectorAll('.notification');
    expect(notificationElements.length).toBe(2);
    
    expect(notificationElements[0]).toHaveClass('success');
    expect(notificationElements[0].textContent).toContain('Success message');
    
    expect(notificationElements[1]).toHaveClass('error');
    expect(notificationElements[1].textContent).toContain('Error message');
  });

  it('should not display container when no notifications', () => {
    notificationsSubject.next([]);
    fixture.detectChanges();

    const container = fixture.nativeElement.querySelector('.notification-container');
    expect(container).toBeFalsy();
  });

  it('should track notifications correctly', () => {
    const notification: Notification = {
      id: 'test-id',
      message: 'Test',
      type: 'info'
    };

    const trackResult = component.trackNotification(0, notification);
    expect(trackResult).toBe('test-id');
  });
});