import { Injectable } from '@angular/core';
import { Observable, from, of, BehaviorSubject } from 'rxjs';
import { map, tap, catchError } from 'rxjs/operators';

export interface CachedImage {
  url: string;
  prompt: string;
  characterId?: string;
  timestamp: Date;
  size: number;
  optimizedUrl?: string;
}

export interface ImageCacheStats {
  totalImages: number;
  totalSize: number;
  hitRate: number;
  oldestImage: Date | null;
  newestImage: Date | null;
}

@Injectable({
  providedIn: 'root'
})
export class ImageCacheService {
  private readonly CACHE_KEY = 'ai-game-master-image-cache';
  private readonly MAX_CACHE_SIZE = 50 * 1024 * 1024; // 50MB
  private readonly MAX_CACHE_ITEMS = 100;
  private readonly CACHE_EXPIRY_DAYS = 7;

  private cacheStats = new BehaviorSubject<ImageCacheStats>({
    totalImages: 0,
    totalSize: 0,
    hitRate: 0,
    oldestImage: null,
    newestImage: null
  });

  private hitCount = 0;
  private missCount = 0;

  public readonly cacheStats$ = this.cacheStats.asObservable();

  constructor() {
    this.initializeCache();
  }

  /**
   * Get cached image if available
   */
  getCachedImage(prompt: string, characterId?: string): Observable<string | null> {
    const cacheKey = this.generateCacheKey(prompt, characterId);
    
    return from(this.getFromCache(cacheKey)).pipe(
      map(cachedImage => {
        if (cachedImage && this.isValidCache(cachedImage)) {
          this.hitCount++;
          this.updateCacheStats();
          return cachedImage.optimizedUrl || cachedImage.url;
        }
        
        this.missCount++;
        this.updateCacheStats();
        return null;
      }),
      catchError(error => {
        console.warn('Cache retrieval error:', error);
        this.missCount++;
        this.updateCacheStats();
        return of(null);
      })
    );
  }

  /**
   * Cache an image with optimization
   */
  cacheImage(url: string, prompt: string, characterId?: string): Observable<string> {
    const cacheKey = this.generateCacheKey(prompt, characterId);
    
    return this.optimizeImage(url).pipe(
      tap(optimizedUrl => {
        const cachedImage: CachedImage = {
          url,
          prompt,
          characterId,
          timestamp: new Date(),
          size: this.estimateImageSize(url),
          optimizedUrl: optimizedUrl !== url ? optimizedUrl : undefined
        };
        
        this.saveToCache(cacheKey, cachedImage);
        this.cleanupCache();
        this.updateCacheStats();
      }),
      catchError(error => {
        console.warn('Image caching error:', error);
        // Still cache the original URL even if optimization fails
        const cachedImage: CachedImage = {
          url,
          prompt,
          characterId,
          timestamp: new Date(),
          size: this.estimateImageSize(url)
        };
        
        this.saveToCache(cacheKey, cachedImage);
        return of(url);
      })
    );
  }

  /**
   * Preload and cache images for better performance
   */
  preloadImages(imageUrls: string[]): Observable<void> {
    const preloadPromises = imageUrls.map(url => this.preloadSingleImage(url));
    
    return from(Promise.allSettled(preloadPromises)).pipe(
      map(() => void 0),
      catchError(error => {
        console.warn('Image preloading error:', error);
        return of(void 0);
      })
    );
  }

  /**
   * Clear expired cache entries
   */
  clearExpiredCache(): Observable<void> {
    return from(this.performCacheCleanup()).pipe(
      tap(() => this.updateCacheStats()),
      map(() => void 0)
    );
  }

  /**
   * Clear all cached images
   */
  clearAllCache(): Observable<void> {
    return from(this.clearCache()).pipe(
      tap(() => {
        this.hitCount = 0;
        this.missCount = 0;
        this.updateCacheStats();
      }),
      map(() => void 0)
    );
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): ImageCacheStats {
    return this.cacheStats.value;
  }

  // Private methods

  private initializeCache(): void {
    // Initialize IndexedDB for image caching if available
    if ('indexedDB' in window) {
      this.initIndexedDB();
    }
    this.updateCacheStats();
  }

  private generateCacheKey(prompt: string, characterId?: string): string {
    const baseKey = prompt.toLowerCase().replace(/[^a-z0-9]/g, '');
    return characterId ? `${baseKey}_${characterId}` : baseKey;
  }

  private async getFromCache(cacheKey: string): Promise<CachedImage | null> {
    try {
      if ('indexedDB' in window) {
        return await this.getFromIndexedDB(cacheKey);
      } else {
        return this.getFromLocalStorage(cacheKey);
      }
    } catch (error) {
      console.warn('Cache retrieval failed:', error);
      return null;
    }
  }

  private async saveToCache(cacheKey: string, cachedImage: CachedImage): Promise<void> {
    try {
      if ('indexedDB' in window) {
        await this.saveToIndexedDB(cacheKey, cachedImage);
      } else {
        this.saveToLocalStorage(cacheKey, cachedImage);
      }
    } catch (error) {
      console.warn('Cache save failed:', error);
    }
  }

  private isValidCache(cachedImage: CachedImage): boolean {
    const now = new Date();
    const expiryDate = new Date(cachedImage.timestamp);
    expiryDate.setDate(expiryDate.getDate() + this.CACHE_EXPIRY_DAYS);
    
    return now < expiryDate;
  }

  private optimizeImage(url: string): Observable<string> {
    return new Observable(observer => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          
          if (!ctx) {
            observer.next(url);
            observer.complete();
            return;
          }

          // Optimize dimensions (max 1024x1024 for game images)
          const maxSize = 1024;
          let { width, height } = img;
          
          if (width > maxSize || height > maxSize) {
            const ratio = Math.min(maxSize / width, maxSize / height);
            width *= ratio;
            height *= ratio;
          }

          canvas.width = width;
          canvas.height = height;
          
          // Draw and compress
          ctx.drawImage(img, 0, 0, width, height);
          
          canvas.toBlob(
            blob => {
              if (blob) {
                const optimizedUrl = URL.createObjectURL(blob);
                observer.next(optimizedUrl);
              } else {
                observer.next(url);
              }
              observer.complete();
            },
            'image/jpeg',
            0.85 // 85% quality for good balance
          );
        } catch (error) {
          console.warn('Image optimization failed:', error);
          observer.next(url);
          observer.complete();
        }
      };
      
      img.onerror = () => {
        observer.next(url);
        observer.complete();
      };
      
      img.src = url;
    });
  }

  private preloadSingleImage(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(`Failed to preload image: ${url}`));
      img.src = url;
    });
  }

  private estimateImageSize(url: string): number {
    // Rough estimate based on URL or default size
    return 500 * 1024; // 500KB default estimate
  }

  private async performCacheCleanup(): Promise<void> {
    try {
      if ('indexedDB' in window) {
        await this.cleanupIndexedDB();
      } else {
        this.cleanupLocalStorage();
      }
    } catch (error) {
      console.warn('Cache cleanup failed:', error);
    }
  }

  private cleanupCache(): void {
    // Perform cleanup in background
    setTimeout(() => {
      this.performCacheCleanup().catch(error => 
        console.warn('Background cache cleanup failed:', error)
      );
    }, 1000);
  }

  private updateCacheStats(): void {
    this.getCacheStatsFromStorage().then(stats => {
      const totalRequests = this.hitCount + this.missCount;
      const hitRate = totalRequests > 0 ? (this.hitCount / totalRequests) * 100 : 0;
      
      this.cacheStats.next({
        ...stats,
        hitRate
      });
    });
  }

  // IndexedDB implementation
  private async initIndexedDB(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('AIGameMasterImageCache', 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('images')) {
          db.createObjectStore('images', { keyPath: 'key' });
        }
      };
    });
  }

  private async getFromIndexedDB(cacheKey: string): Promise<CachedImage | null> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('AIGameMasterImageCache', 1);
      
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction(['images'], 'readonly');
        const store = transaction.objectStore('images');
        const getRequest = store.get(cacheKey);
        
        getRequest.onsuccess = () => {
          const result = getRequest.result;
          resolve(result ? result.data : null);
        };
        
        getRequest.onerror = () => reject(getRequest.error);
      };
      
      request.onerror = () => reject(request.error);
    });
  }

  private async saveToIndexedDB(cacheKey: string, cachedImage: CachedImage): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('AIGameMasterImageCache', 1);
      
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction(['images'], 'readwrite');
        const store = transaction.objectStore('images');
        
        const saveRequest = store.put({
          key: cacheKey,
          data: cachedImage
        });
        
        saveRequest.onsuccess = () => resolve();
        saveRequest.onerror = () => reject(saveRequest.error);
      };
      
      request.onerror = () => reject(request.error);
    });
  }

  private async cleanupIndexedDB(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('AIGameMasterImageCache', 1);
      
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction(['images'], 'readwrite');
        const store = transaction.objectStore('images');
        const getAllRequest = store.getAll();
        
        getAllRequest.onsuccess = () => {
          const items = getAllRequest.result;
          const now = new Date();
          let totalSize = 0;
          
          // Sort by timestamp and remove expired/excess items
          const validItems = items
            .filter(item => {
              const expiryDate = new Date(item.data.timestamp);
              expiryDate.setDate(expiryDate.getDate() + this.CACHE_EXPIRY_DAYS);
              return now < expiryDate;
            })
            .sort((a, b) => new Date(b.data.timestamp).getTime() - new Date(a.data.timestamp).getTime());
          
          // Remove excess items
          const itemsToKeep = validItems.slice(0, this.MAX_CACHE_ITEMS);
          const itemsToRemove = items.filter(item => 
            !itemsToKeep.some(keepItem => keepItem.key === item.key)
          );
          
          // Calculate size and remove if over limit
          for (const item of itemsToKeep) {
            totalSize += item.data.size;
          }
          
          if (totalSize > this.MAX_CACHE_SIZE) {
            // Remove oldest items until under size limit
            while (totalSize > this.MAX_CACHE_SIZE && itemsToKeep.length > 0) {
              const removed = itemsToKeep.pop();
              if (removed) {
                itemsToRemove.push(removed);
                totalSize -= removed.data.size;
              }
            }
          }
          
          // Remove items from IndexedDB
          const deletePromises = itemsToRemove.map(item => 
            new Promise<void>((resolveDelete, rejectDelete) => {
              const deleteRequest = store.delete(item.key);
              deleteRequest.onsuccess = () => resolveDelete();
              deleteRequest.onerror = () => rejectDelete(deleteRequest.error);
            })
          );
          
          Promise.all(deletePromises)
            .then(() => resolve())
            .catch(reject);
        };
        
        getAllRequest.onerror = () => reject(getAllRequest.error);
      };
      
      request.onerror = () => reject(request.error);
    });
  }

  // LocalStorage fallback implementation
  private getFromLocalStorage(cacheKey: string): CachedImage | null {
    try {
      const cached = localStorage.getItem(`${this.CACHE_KEY}_${cacheKey}`);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      console.warn('LocalStorage retrieval failed:', error);
      return null;
    }
  }

  private saveToLocalStorage(cacheKey: string, cachedImage: CachedImage): void {
    try {
      localStorage.setItem(`${this.CACHE_KEY}_${cacheKey}`, JSON.stringify(cachedImage));
    } catch (error) {
      console.warn('LocalStorage save failed:', error);
    }
  }

  private cleanupLocalStorage(): void {
    try {
      const keys = Object.keys(localStorage).filter(key => key.startsWith(this.CACHE_KEY));
      const items: Array<{ key: string; data: CachedImage }> = [];
      
      for (const key of keys) {
        try {
          const data = JSON.parse(localStorage.getItem(key) || '');
          items.push({ key, data });
        } catch (error) {
          // Remove invalid items
          localStorage.removeItem(key);
        }
      }
      
      // Remove expired items
      const now = new Date();
      const validItems = items.filter(item => {
        const expiryDate = new Date(item.data.timestamp);
        expiryDate.setDate(expiryDate.getDate() + this.CACHE_EXPIRY_DAYS);
        
        if (now >= expiryDate) {
          localStorage.removeItem(item.key);
          return false;
        }
        return true;
      });
      
      // Remove excess items (keep newest)
      if (validItems.length > this.MAX_CACHE_ITEMS) {
        validItems
          .sort((a, b) => new Date(a.data.timestamp).getTime() - new Date(b.data.timestamp).getTime())
          .slice(0, validItems.length - this.MAX_CACHE_ITEMS)
          .forEach(item => localStorage.removeItem(item.key));
      }
    } catch (error) {
      console.warn('LocalStorage cleanup failed:', error);
    }
  }

  private async clearCache(): Promise<void> {
    try {
      if ('indexedDB' in window) {
        const request = indexedDB.open('AIGameMasterImageCache', 1);
        return new Promise((resolve, reject) => {
          request.onsuccess = () => {
            const db = request.result;
            const transaction = db.transaction(['images'], 'readwrite');
            const store = transaction.objectStore('images');
            const clearRequest = store.clear();
            
            clearRequest.onsuccess = () => resolve();
            clearRequest.onerror = () => reject(clearRequest.error);
          };
          
          request.onerror = () => reject(request.error);
        });
      } else {
        const keys = Object.keys(localStorage).filter(key => key.startsWith(this.CACHE_KEY));
        keys.forEach(key => localStorage.removeItem(key));
      }
    } catch (error) {
      console.warn('Cache clear failed:', error);
    }
  }

  private async getCacheStatsFromStorage(): Promise<Omit<ImageCacheStats, 'hitRate'>> {
    try {
      if ('indexedDB' in window) {
        return await this.getIndexedDBStats();
      } else {
        return this.getLocalStorageStats();
      }
    } catch (error) {
      console.warn('Failed to get cache stats:', error);
      return {
        totalImages: 0,
        totalSize: 0,
        oldestImage: null,
        newestImage: null
      };
    }
  }

  private async getIndexedDBStats(): Promise<Omit<ImageCacheStats, 'hitRate'>> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('AIGameMasterImageCache', 1);
      
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction(['images'], 'readonly');
        const store = transaction.objectStore('images');
        const getAllRequest = store.getAll();
        
        getAllRequest.onsuccess = () => {
          const items = getAllRequest.result;
          let totalSize = 0;
          let oldestImage: Date | null = null;
          let newestImage: Date | null = null;
          
          for (const item of items) {
            totalSize += item.data.size;
            const timestamp = new Date(item.data.timestamp);
            
            if (!oldestImage || timestamp < oldestImage) {
              oldestImage = timestamp;
            }
            if (!newestImage || timestamp > newestImage) {
              newestImage = timestamp;
            }
          }
          
          resolve({
            totalImages: items.length,
            totalSize,
            oldestImage,
            newestImage
          });
        };
        
        getAllRequest.onerror = () => reject(getAllRequest.error);
      };
      
      request.onerror = () => reject(request.error);
    });
  }

  private getLocalStorageStats(): Omit<ImageCacheStats, 'hitRate'> {
    const keys = Object.keys(localStorage).filter(key => key.startsWith(this.CACHE_KEY));
    let totalSize = 0;
    let oldestImage: Date | null = null;
    let newestImage: Date | null = null;
    
    for (const key of keys) {
      try {
        const data: CachedImage = JSON.parse(localStorage.getItem(key) || '');
        totalSize += data.size;
        const timestamp = new Date(data.timestamp);
        
        if (!oldestImage || timestamp < oldestImage) {
          oldestImage = timestamp;
        }
        if (!newestImage || timestamp > newestImage) {
          newestImage = timestamp;
        }
      } catch (error) {
        // Skip invalid entries
      }
    }
    
    return {
      totalImages: keys.length,
      totalSize,
      oldestImage,
      newestImage
    };
  }
}