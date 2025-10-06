import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, from, of } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';

export interface ServiceWorkerStatus {
  isSupported: boolean;
  isRegistered: boolean;
  isActive: boolean;
  updateAvailable: boolean;
  offlineReady: boolean;
}

export interface CacheStatus {
  [cacheName: string]: {
    itemCount: number;
    items: string[];
  };
}

@Injectable({
  providedIn: 'root'
})
export class ServiceWorkerService {
  private registration: ServiceWorkerRegistration | null = null;
  private statusSubject = new BehaviorSubject<ServiceWorkerStatus>({
    isSupported: 'serviceWorker' in navigator,
    isRegistered: false,
    isActive: false,
    updateAvailable: false,
    offlineReady: false
  });

  public readonly status$ = this.statusSubject.asObservable();

  constructor() {
    this.initializeServiceWorker();
  }

  /**
   * Initialize service worker
   */
  private async initializeServiceWorker(): Promise<void> {
    if (!('serviceWorker' in navigator)) {
      console.warn('Service Worker not supported');
      return;
    }

    try {
      this.registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });

      console.log('Service Worker registered successfully');
      
      this.updateStatus({
        isRegistered: true,
        isActive: this.registration.active !== null
      });

      // Listen for updates
      this.registration.addEventListener('updatefound', () => {
        this.handleUpdateFound();
      });

      // Listen for controller changes
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        this.updateStatus({ isActive: true });
        window.location.reload();
      });

      // Check if already controlled
      if (navigator.serviceWorker.controller) {
        this.updateStatus({ 
          isActive: true,
          offlineReady: true 
        });
      }

    } catch (error) {
      console.error('Service Worker registration failed:', error);
    }
  }

  /**
   * Handle service worker update
   */
  private handleUpdateFound(): void {
    if (!this.registration) return;

    const newWorker = this.registration.installing;
    if (!newWorker) return;

    newWorker.addEventListener('statechange', () => {
      if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
        this.updateStatus({ updateAvailable: true });
      }
    });
  }

  /**
   * Update service worker status
   */
  private updateStatus(updates: Partial<ServiceWorkerStatus>): void {
    const currentStatus = this.statusSubject.value;
    this.statusSubject.next({ ...currentStatus, ...updates });
  }

  /**
   * Activate waiting service worker
   */
  activateUpdate(): Observable<boolean> {
    if (!this.registration || !this.registration.waiting) {
      return of(false);
    }

    return new Observable(observer => {
      this.registration!.waiting!.postMessage({ type: 'SKIP_WAITING' });
      
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        observer.next(true);
        observer.complete();
      });

      // Timeout after 10 seconds
      setTimeout(() => {
        observer.next(false);
        observer.complete();
      }, 10000);
    });
  }

  /**
   * Cache an image through service worker
   */
  cacheImage(url: string, prompt: string): Observable<boolean> {
    if (!navigator.serviceWorker.controller) {
      return of(false);
    }

    return new Observable(observer => {
      const messageChannel = new MessageChannel();
      
      messageChannel.port1.onmessage = (event) => {
        observer.next(event.data.success || false);
        observer.complete();
      };

      navigator.serviceWorker.controller!.postMessage({
        type: 'CACHE_IMAGE',
        payload: { url, prompt }
      }, [messageChannel.port2]);

      // Timeout after 30 seconds
      setTimeout(() => {
        observer.next(false);
        observer.complete();
      }, 30000);
    });
  }

  /**
   * Clear cache through service worker
   */
  clearCache(cacheType: string = 'all'): Observable<boolean> {
    if (!navigator.serviceWorker.controller) {
      return of(false);
    }

    return new Observable(observer => {
      const messageChannel = new MessageChannel();
      
      messageChannel.port1.onmessage = (event) => {
        observer.next(true);
        observer.complete();
      };

      navigator.serviceWorker.controller!.postMessage({
        type: 'CLEAR_CACHE',
        payload: { cacheType }
      }, [messageChannel.port2]);

      // Timeout after 10 seconds
      setTimeout(() => {
        observer.next(false);
        observer.complete();
      }, 10000);
    });
  }

  /**
   * Get cache status from service worker
   */
  getCacheStatus(): Observable<CacheStatus> {
    if (!navigator.serviceWorker.controller) {
      return of({});
    }

    return new Observable(observer => {
      const messageChannel = new MessageChannel();
      
      messageChannel.port1.onmessage = (event) => {
        if (event.data.type === 'CACHE_STATUS_RESPONSE') {
          observer.next(event.data.payload);
          observer.complete();
        } else if (event.data.type === 'CACHE_STATUS_ERROR') {
          observer.error(new Error(event.data.payload));
        }
      };

      navigator.serviceWorker.controller!.postMessage({
        type: 'GET_CACHE_STATUS'
      }, [messageChannel.port2]);

      // Timeout after 5 seconds
      setTimeout(() => {
        observer.next({});
        observer.complete();
      }, 5000);
    });
  }

  /**
   * Preload assets through service worker
   */
  preloadAssets(assets: string[]): Observable<boolean> {
    if (!navigator.serviceWorker.controller) {
      return of(false);
    }

    return new Observable(observer => {
      const messageChannel = new MessageChannel();
      
      messageChannel.port1.onmessage = (event) => {
        observer.next(true);
        observer.complete();
      };

      navigator.serviceWorker.controller!.postMessage({
        type: 'PRELOAD_ASSETS',
        payload: { assets }
      }, [messageChannel.port2]);

      // Timeout after 60 seconds
      setTimeout(() => {
        observer.next(false);
        observer.complete();
      }, 60000);
    });
  }

  /**
   * Check if app is running offline
   */
  isOffline(): boolean {
    return !navigator.onLine;
  }

  /**
   * Get network status observable
   */
  getNetworkStatus(): Observable<boolean> {
    return new Observable(observer => {
      const updateOnlineStatus = () => {
        observer.next(navigator.onLine);
      };

      window.addEventListener('online', updateOnlineStatus);
      window.addEventListener('offline', updateOnlineStatus);

      // Initial status
      updateOnlineStatus();

      // Cleanup
      return () => {
        window.removeEventListener('online', updateOnlineStatus);
        window.removeEventListener('offline', updateOnlineStatus);
      };
    });
  }

  /**
   * Register for background sync
   */
  registerBackgroundSync(tag: string): Observable<boolean> {
    if (!this.registration || !('sync' in this.registration)) {
      return of(false);
    }

    return from((this.registration as any).sync.register(tag)).pipe(
      map(() => true),
      catchError(error => {
        console.error('Background sync registration failed:', error);
        return of(false);
      })
    );
  }

  /**
   * Get current service worker status
   */
  getCurrentStatus(): ServiceWorkerStatus {
    return this.statusSubject.value;
  }

  /**
   * Unregister service worker
   */
  unregister(): Observable<boolean> {
    if (!this.registration) {
      return of(false);
    }

    return from(this.registration.unregister()).pipe(
      tap(success => {
        if (success) {
          this.updateStatus({
            isRegistered: false,
            isActive: false,
            updateAvailable: false,
            offlineReady: false
          });
        }
      }),
      catchError(error => {
        console.error('Service Worker unregistration failed:', error);
        return of(false);
      })
    );
  }
}