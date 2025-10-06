import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { map, tap, catchError } from 'rxjs/operators';
import { Message } from '../../models/game.model';

export interface PaginatedMessages {
  messages: Message[];
  hasMore: boolean;
  totalCount: number;
  currentPage: number;
  pageSize: number;
}

export interface ConversationPage {
  messages: Message[];
  pageNumber: number;
  timestamp: Date;
}

@Injectable({
  providedIn: 'root'
})
export class ConversationPaginationService {
  private readonly DEFAULT_PAGE_SIZE = 20;
  private readonly CACHE_SIZE = 5; // Cache last 5 pages
  
  private conversationCache = new Map<string, ConversationPage>();
  private currentConversation: Message[] = [];
  private currentGameId: string | null = null;
  
  private paginatedMessagesSubject = new BehaviorSubject<PaginatedMessages>({
    messages: [],
    hasMore: false,
    totalCount: 0,
    currentPage: 0,
    pageSize: this.DEFAULT_PAGE_SIZE
  });

  public readonly paginatedMessages$ = this.paginatedMessagesSubject.asObservable();

  constructor() {}

  /**
   * Initialize pagination for a conversation
   */
  initializeConversation(gameId: string, messages: Message[], pageSize: number = this.DEFAULT_PAGE_SIZE): void {
    this.currentGameId = gameId;
    this.currentConversation = [...messages];
    this.conversationCache.clear();
    
    // Load the most recent page first
    this.loadPage(0, pageSize, true);
  }

  /**
   * Load a specific page of messages
   */
  loadPage(pageNumber: number, pageSize: number = this.DEFAULT_PAGE_SIZE, isInitial: boolean = false): Observable<PaginatedMessages> {
    if (!this.currentGameId) {
      return of(this.getEmptyPaginatedMessages(pageSize));
    }

    const cacheKey = `${this.currentGameId}_${pageNumber}_${pageSize}`;
    
    // Check cache first
    if (this.conversationCache.has(cacheKey)) {
      const cachedPage = this.conversationCache.get(cacheKey)!;
      const paginatedResult = this.createPaginatedResult(cachedPage.messages, pageNumber, pageSize);
      
      if (!isInitial) {
        this.paginatedMessagesSubject.next(paginatedResult);
      }
      
      return of(paginatedResult);
    }

    // Calculate pagination
    const totalCount = this.currentConversation.length;
    const startIndex = Math.max(0, totalCount - (pageNumber + 1) * pageSize);
    const endIndex = totalCount - pageNumber * pageSize;
    
    const pageMessages = this.currentConversation.slice(startIndex, endIndex);
    
    // Cache the page
    const conversationPage: ConversationPage = {
      messages: pageMessages,
      pageNumber,
      timestamp: new Date()
    };
    
    this.cacheConversationPage(cacheKey, conversationPage);
    
    const paginatedResult = this.createPaginatedResult(pageMessages, pageNumber, pageSize);
    
    if (!isInitial) {
      this.paginatedMessagesSubject.next(paginatedResult);
    }
    
    return of(paginatedResult);
  }

  /**
   * Load next page of messages (older messages)
   */
  loadNextPage(): Observable<PaginatedMessages> {
    const currentState = this.paginatedMessagesSubject.value;
    
    if (!currentState.hasMore) {
      return of(currentState);
    }
    
    return this.loadPage(currentState.currentPage + 1, currentState.pageSize).pipe(
      tap(newPage => {
        // Merge with existing messages for infinite scroll
        const mergedMessages = [...currentState.messages, ...newPage.messages];
        const mergedResult: PaginatedMessages = {
          ...newPage,
          messages: mergedMessages
        };
        
        this.paginatedMessagesSubject.next(mergedResult);
      })
    );
  }

  /**
   * Load previous page of messages (newer messages)
   */
  loadPreviousPage(): Observable<PaginatedMessages> {
    const currentState = this.paginatedMessagesSubject.value;
    
    if (currentState.currentPage === 0) {
      return of(currentState);
    }
    
    return this.loadPage(currentState.currentPage - 1, currentState.pageSize);
  }

  /**
   * Add new message and update current page
   */
  addMessage(message: Message): void {
    if (!this.currentGameId) {
      return;
    }

    this.currentConversation.push(message);
    
    // Invalidate cache for affected pages
    this.invalidateCache();
    
    // Reload current page to include new message
    const currentState = this.paginatedMessagesSubject.value;
    this.loadPage(0, currentState.pageSize).subscribe(updatedPage => {
      this.paginatedMessagesSubject.next(updatedPage);
    });
  }

  /**
   * Update multiple messages (for bulk updates)
   */
  updateMessages(messages: Message[]): void {
    if (!this.currentGameId) {
      return;
    }

    this.currentConversation = [...messages];
    this.invalidateCache();
    
    // Reload current page
    const currentState = this.paginatedMessagesSubject.value;
    this.loadPage(currentState.currentPage, currentState.pageSize).subscribe(updatedPage => {
      this.paginatedMessagesSubject.next(updatedPage);
    });
  }

  /**
   * Get messages around a specific message (for search results)
   */
  getMessagesAroundIndex(targetIndex: number, contextSize: number = 10): Observable<PaginatedMessages> {
    if (!this.currentGameId || targetIndex < 0 || targetIndex >= this.currentConversation.length) {
      return of(this.getEmptyPaginatedMessages());
    }

    const startIndex = Math.max(0, targetIndex - contextSize);
    const endIndex = Math.min(this.currentConversation.length, targetIndex + contextSize + 1);
    
    const contextMessages = this.currentConversation.slice(startIndex, endIndex);
    
    const result: PaginatedMessages = {
      messages: contextMessages,
      hasMore: endIndex < this.currentConversation.length,
      totalCount: this.currentConversation.length,
      currentPage: Math.floor(targetIndex / this.DEFAULT_PAGE_SIZE),
      pageSize: contextSize * 2 + 1
    };
    
    return of(result);
  }

  /**
   * Search messages with pagination
   */
  searchMessages(query: string, pageSize: number = this.DEFAULT_PAGE_SIZE): Observable<PaginatedMessages> {
    if (!this.currentGameId || !query.trim()) {
      return of(this.getEmptyPaginatedMessages(pageSize));
    }

    const searchTerm = query.toLowerCase().trim();
    const matchingMessages = this.currentConversation.filter(message =>
      message.content.toLowerCase().includes(searchTerm)
    );

    const result: PaginatedMessages = {
      messages: matchingMessages.slice(0, pageSize),
      hasMore: matchingMessages.length > pageSize,
      totalCount: matchingMessages.length,
      currentPage: 0,
      pageSize
    };

    return of(result);
  }

  /**
   * Get conversation statistics
   */
  getConversationStats(): Observable<{
    totalMessages: number;
    userMessages: number;
    assistantMessages: number;
    averageMessageLength: number;
    conversationDuration: number; // in minutes
  }> {
    if (!this.currentConversation.length) {
      return of({
        totalMessages: 0,
        userMessages: 0,
        assistantMessages: 0,
        averageMessageLength: 0,
        conversationDuration: 0
      });
    }

    const userMessages = this.currentConversation.filter(m => m.role === 'user').length;
    const assistantMessages = this.currentConversation.filter(m => m.role === 'assistant').length;
    const totalLength = this.currentConversation.reduce((sum, m) => sum + m.content.length, 0);
    const averageMessageLength = totalLength / this.currentConversation.length;
    
    const firstMessage = this.currentConversation[0];
    const lastMessage = this.currentConversation[this.currentConversation.length - 1];
    const conversationDuration = (lastMessage.timestamp.getTime() - firstMessage.timestamp.getTime()) / (1000 * 60);

    return of({
      totalMessages: this.currentConversation.length,
      userMessages,
      assistantMessages,
      averageMessageLength: Math.round(averageMessageLength),
      conversationDuration: Math.round(conversationDuration)
    });
  }

  /**
   * Export conversation data for backup/analysis
   */
  exportConversation(): Observable<{
    gameId: string;
    messages: Message[];
    exportDate: Date;
    stats: any;
  }> {
    if (!this.currentGameId) {
      return of({
        gameId: '',
        messages: [],
        exportDate: new Date(),
        stats: {}
      });
    }

    return this.getConversationStats().pipe(
      map(stats => ({
        gameId: this.currentGameId!,
        messages: this.currentConversation,
        exportDate: new Date(),
        stats
      }))
    );
  }

  /**
   * Clear pagination state
   */
  clearPagination(): void {
    this.currentGameId = null;
    this.currentConversation = [];
    this.conversationCache.clear();
    this.paginatedMessagesSubject.next(this.getEmptyPaginatedMessages());
  }

  /**
   * Get current pagination state
   */
  getCurrentState(): PaginatedMessages {
    return this.paginatedMessagesSubject.value;
  }

  // Private helper methods

  private createPaginatedResult(messages: Message[], pageNumber: number, pageSize: number): PaginatedMessages {
    const totalCount = this.currentConversation.length;
    const totalPages = Math.ceil(totalCount / pageSize);
    const hasMore = pageNumber < totalPages - 1;

    return {
      messages,
      hasMore,
      totalCount,
      currentPage: pageNumber,
      pageSize
    };
  }

  private cacheConversationPage(cacheKey: string, page: ConversationPage): void {
    // Implement LRU cache behavior
    if (this.conversationCache.size >= this.CACHE_SIZE) {
      // Remove oldest entry
      const oldestKey = Array.from(this.conversationCache.keys())[0];
      this.conversationCache.delete(oldestKey);
    }
    
    this.conversationCache.set(cacheKey, page);
  }

  private invalidateCache(): void {
    this.conversationCache.clear();
  }

  private getEmptyPaginatedMessages(pageSize: number = this.DEFAULT_PAGE_SIZE): PaginatedMessages {
    return {
      messages: [],
      hasMore: false,
      totalCount: 0,
      currentPage: 0,
      pageSize
    };
  }
}