import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CampaignService } from './campaign.service';
import { SupabaseService } from './supabase.service';
import { Campaign, CampaignProgress } from '../../models/campaign.model';

describe('CampaignService', () => {
  let service: CampaignService;
  let mockSupabaseService: jasmine.SpyObj<SupabaseService>;
  let mockSupabaseClient: any;

  const mockCampaignData = {
    id: 'campaign-1',
    title: 'The Chrono-Waste',
    description: 'A survival adventure in a time-shattered world',
    acts: [
      {
        id: 'act-1',
        title: 'The Awakening',
        milestones: [
          {
            id: 'milestone-1',
            title: 'First Steps',
            objective: 'Explore the wasteland',
            description: 'Begin your journey'
          }
        ]
      }
    ],
    created_at: '2024-01-01T00:00:00Z'
  };

  const mockProgressData = {
    id: 'progress-1',
    user_id: 'user-1',
    campaign_id: 'campaign-1',
    current_act: 'act-1',
    current_milestone: 'milestone-1',
    completed_milestones: [],
    started_at: '2024-01-01T00:00:00Z',
    last_played_at: '2024-01-01T00:00:00Z'
  };

  beforeEach(() => {
    // Create a more flexible mock that can handle different query chains
    const createMockQueryBuilder = (data: any, error: any = null) => ({
      select: jasmine.createSpy('select').and.returnValue({
        order: jasmine.createSpy('order').and.returnValue(Promise.resolve({ data, error })),
        eq: jasmine.createSpy('eq').and.returnValue({
          single: jasmine.createSpy('single').and.returnValue(Promise.resolve({ data, error })),
          maybeSingle: jasmine.createSpy('maybeSingle').and.returnValue(Promise.resolve({ data, error })),
          order: jasmine.createSpy('order').and.returnValue(Promise.resolve({ data, error }))
        })
      }),
      insert: jasmine.createSpy('insert').and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          single: jasmine.createSpy('single').and.returnValue(Promise.resolve({ data, error }))
        })
      }),
      update: jasmine.createSpy('update').and.returnValue({
        eq: jasmine.createSpy('eq').and.returnValue({
          select: jasmine.createSpy('select').and.returnValue({
            single: jasmine.createSpy('single').and.returnValue(Promise.resolve({ data, error }))
          })
        })
      })
    });

    mockSupabaseClient = {
      from: jasmine.createSpy('from').and.callFake((table: string) => {
        if (table === 'campaigns') {
          return createMockQueryBuilder([mockCampaignData]);
        } else if (table === 'campaign_progress') {
          return createMockQueryBuilder([mockProgressData]);
        }
        return createMockQueryBuilder(null);
      })
    };

    mockSupabaseService = jasmine.createSpyObj('SupabaseService', [], {
      client: mockSupabaseClient
    });

    TestBed.configureTestingModule({
      providers: [
        CampaignService,
        { provide: SupabaseService, useValue: mockSupabaseService }
      ]
    });

    service = TestBed.inject(CampaignService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getCampaigns', () => {
    it('should fetch and return campaigns', (done) => {
      service.getCampaigns().subscribe(campaigns => {
        expect(campaigns).toHaveSize(1);
        expect(campaigns[0].id).toBe('campaign-1');
        expect(campaigns[0].title).toBe('The Chrono-Waste');
        expect(campaigns[0].createdAt).toBeInstanceOf(Date);
        done();
      });

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('campaigns');
    });

    it('should handle errors when fetching campaigns', (done) => {
      const errorResponse = { data: null, error: { message: 'Database error' } };
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          order: jasmine.createSpy('order').and.returnValue(Promise.resolve(errorResponse))
        })
      });

      service.getCampaigns().subscribe({
        next: () => fail('Should have thrown an error'),
        error: (error) => {
          expect(error.message).toContain('Failed to fetch campaigns');
          done();
        }
      });
    });
  });

  describe('getCampaignById', () => {
    it('should fetch and return a specific campaign', (done) => {
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            single: jasmine.createSpy('single').and.returnValue(Promise.resolve({ data: mockCampaignData, error: null }))
          })
        })
      });

      service.getCampaignById('campaign-1').subscribe(campaign => {
        expect(campaign.id).toBe('campaign-1');
        expect(campaign.title).toBe('The Chrono-Waste');
        done();
      });
    });

    it('should handle campaign not found', (done) => {
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            single: jasmine.createSpy('single').and.returnValue(Promise.resolve({ data: null, error: null }))
          })
        })
      });

      service.getCampaignById('nonexistent').subscribe({
        next: () => fail('Should have thrown an error'),
        error: (error) => {
          expect(error.message).toBe('Campaign not found');
          done();
        }
      });
    });
  });

  describe('getCampaignProgress', () => {
    it('should fetch and return user campaign progress', (done) => {
      // Override the mock for this specific test to ensure proper chaining
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            order: jasmine.createSpy('order').and.returnValue(Promise.resolve({ data: [mockProgressData], error: null }))
          })
        })
      });

      service.getCampaignProgress('user-1').subscribe(progress => {
        expect(progress).toHaveSize(1);
        expect(progress[0].userId).toBe('user-1');
        expect(progress[0].campaignId).toBe('campaign-1');
        done();
      });
    });
  });

  describe('getCampaignProgressById', () => {
    it('should fetch progress for specific campaign and user', (done) => {
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            eq: jasmine.createSpy('eq').and.returnValue({
              maybeSingle: jasmine.createSpy('maybeSingle').and.returnValue(Promise.resolve({ data: mockProgressData, error: null }))
            })
          })
        })
      });

      service.getCampaignProgressById('user-1', 'campaign-1').subscribe(progress => {
        expect(progress).toBeTruthy();
        expect(progress!.userId).toBe('user-1');
        expect(progress!.campaignId).toBe('campaign-1');
        done();
      });
    });

    it('should return null when no progress found', (done) => {
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            eq: jasmine.createSpy('eq').and.returnValue({
              maybeSingle: jasmine.createSpy('maybeSingle').and.returnValue(Promise.resolve({ data: null, error: null }))
            })
          })
        })
      });

      service.getCampaignProgressById('user-1', 'campaign-1').subscribe(progress => {
        expect(progress).toBeNull();
        done();
      });
    });
  });

  describe('createCampaignProgress', () => {
    it('should create new campaign progress', (done) => {
      const newProgress = {
        userId: 'user-1',
        campaignId: 'campaign-1',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        completedMilestones: [],
        startedAt: new Date('2024-01-01'),
        lastPlayedAt: new Date('2024-01-01')
      };

      service.createCampaignProgress(newProgress).subscribe(progress => {
        expect(progress.userId).toBe('user-1');
        expect(progress.campaignId).toBe('campaign-1');
        done();
      });

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('campaign_progress');
    });
  });

  describe('updateCampaignProgress', () => {
    it('should update existing campaign progress', (done) => {
      const updatedProgress: CampaignProgress = {
        id: 'progress-1',
        userId: 'user-1',
        campaignId: 'campaign-1',
        currentAct: 'act-2',
        currentMilestone: 'milestone-2',
        completedMilestones: ['milestone-1'],
        startedAt: new Date('2024-01-01'),
        lastPlayedAt: new Date('2024-01-02')
      };

      const updatedMockData = {
        ...mockProgressData,
        current_act: 'act-2',
        current_milestone: 'milestone-2',
        completed_milestones: ['milestone-1']
      };

      // Override the mock for this specific test
      mockSupabaseClient.from.and.returnValue({
        update: jasmine.createSpy('update').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            select: jasmine.createSpy('select').and.returnValue({
              single: jasmine.createSpy('single').and.returnValue(Promise.resolve({ data: updatedMockData, error: null }))
            })
          })
        })
      });

      service.updateCampaignProgress(updatedProgress).subscribe(progress => {
        expect(progress.currentAct).toBe('act-2');
        expect(progress.currentMilestone).toBe('milestone-2');
        done();
      });
    });
  });

  describe('startCampaign', () => {
    it('should start a new campaign for user', (done) => {
      // Mock getCampaignById
      spyOn(service, 'getCampaignById').and.returnValue(of({
        id: 'campaign-1',
        title: 'Test Campaign',
        description: 'Test Description',
        acts: [
          {
            id: 'act-1',
            title: 'Act 1',
            milestones: [
              {
                id: 'milestone-1',
                title: 'Milestone 1',
                objective: 'Test objective',
                description: 'Test description'
              }
            ]
          }
        ],
        createdAt: new Date()
      }));

      // Mock createCampaignProgress
      spyOn(service, 'createCampaignProgress').and.returnValue(of({
        id: 'progress-1',
        userId: 'user-1',
        campaignId: 'campaign-1',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        completedMilestones: [],
        startedAt: new Date(),
        lastPlayedAt: new Date()
      }));

      service.startCampaign('user-1', 'campaign-1').subscribe(progress => {
        expect(progress.userId).toBe('user-1');
        expect(progress.campaignId).toBe('campaign-1');
        expect(progress.currentAct).toBe('act-1');
        expect(progress.currentMilestone).toBe('milestone-1');
        done();
      });
    });

    it('should handle campaign with no acts', (done) => {
      spyOn(service, 'getCampaignById').and.returnValue(of({
        id: 'campaign-1',
        title: 'Empty Campaign',
        description: 'No acts',
        acts: [],
        createdAt: new Date()
      }));

      service.startCampaign('user-1', 'campaign-1').subscribe({
        next: () => fail('Should have thrown an error'),
        error: (error) => {
          expect(error.message).toBe('Campaign has no acts or milestones');
          done();
        }
      });
    });
  });

  describe('completeMilestone', () => {
    it('should complete a milestone and update progress', (done) => {
      // Mock the database response for fetching current progress
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            single: jasmine.createSpy('single').and.returnValue(Promise.resolve({ data: mockProgressData, error: null }))
          })
        })
      });

      // Mock updateCampaignProgress
      spyOn(service, 'updateCampaignProgress').and.returnValue(of({
        id: 'progress-1',
        userId: 'user-1',
        campaignId: 'campaign-1',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        completedMilestones: ['milestone-1'],
        startedAt: new Date('2024-01-01'),
        lastPlayedAt: new Date()
      }));

      service.completeMilestone('progress-1', 'milestone-1').subscribe(progress => {
        expect(progress.completedMilestones).toContain('milestone-1');
        done();
      });
    });
  });

  describe('data transformation', () => {
    it('should transform database campaign data correctly', (done) => {
      service.getCampaigns().subscribe(campaigns => {
        const campaign = campaigns[0];
        expect(campaign.id).toBe(mockCampaignData.id);
        expect(campaign.title).toBe(mockCampaignData.title);
        expect(campaign.description).toBe(mockCampaignData.description);
        expect(campaign.acts).toEqual(mockCampaignData.acts);
        expect(campaign.createdAt).toBeInstanceOf(Date);
        done();
      });
    });

    it('should transform database progress data correctly', (done) => {
      // Override the mock for this specific test
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            order: jasmine.createSpy('order').and.returnValue(Promise.resolve({ data: [mockProgressData], error: null }))
          })
        })
      });

      service.getCampaignProgress('user-1').subscribe(progress => {
        const prog = progress[0];
        expect(prog.id).toBe(mockProgressData.id);
        expect(prog.userId).toBe(mockProgressData.user_id);
        expect(prog.campaignId).toBe(mockProgressData.campaign_id);
        expect(prog.currentAct).toBe(mockProgressData.current_act);
        expect(prog.currentMilestone).toBe(mockProgressData.current_milestone);
        expect(prog.completedMilestones).toEqual(mockProgressData.completed_milestones);
        expect(prog.startedAt).toBeInstanceOf(Date);
        expect(prog.lastPlayedAt).toBeInstanceOf(Date);
        done();
      });
    });
  });

  describe('cache management', () => {
    it('should update campaigns cache when fetching', (done) => {
      service.getCampaigns().subscribe(() => {
        service.campaigns$.subscribe(campaigns => {
          expect(campaigns).toHaveSize(1);
          expect(campaigns[0].id).toBe('campaign-1');
          done();
        });
      });
    });

    it('should update user progress cache when fetching', (done) => {
      // Override the mock for this specific test
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            order: jasmine.createSpy('order').and.returnValue(Promise.resolve({ data: [mockProgressData], error: null }))
          })
        })
      });

      service.getCampaignProgress('user-1').subscribe(() => {
        service.userProgress$.subscribe(progress => {
          expect(progress).toHaveSize(1);
          expect(progress[0].userId).toBe('user-1');
          done();
        });
      });
    });
  });

  describe('Progress Tracking and Persistence', () => {
    const mockCampaign: Campaign = {
      id: 'campaign-1',
      title: 'Test Campaign',
      description: 'Test Description',
      acts: [
        {
          id: 'act-1',
          title: 'Act 1',
          milestones: [
            {
              id: 'milestone-1',
              title: 'First Milestone',
              objective: 'Find the ancient artifact',
              description: 'Locate and retrieve the ancient artifact'
            },
            {
              id: 'milestone-2',
              title: 'Second Milestone',
              objective: 'Defeat the guardian',
              description: 'Overcome the guardian protecting the artifact'
            }
          ]
        },
        {
          id: 'act-2',
          title: 'Act 2',
          milestones: [
            {
              id: 'milestone-3',
              title: 'Third Milestone',
              objective: 'Return to the village',
              description: 'Bring the artifact back to the village'
            }
          ]
        }
      ],
      createdAt: new Date()
    };

    const mockProgress: CampaignProgress = {
      id: 'progress-1',
      userId: 'user-1',
      campaignId: 'campaign-1',
      currentAct: 'act-1',
      currentMilestone: 'milestone-1',
      completedMilestones: [],
      startedAt: new Date('2023-01-01'),
      lastPlayedAt: new Date('2023-01-02')
    };

    describe('detectMilestoneCompletion', () => {
      it('should detect milestone completion based on conversation history', fakeAsync(() => {
        const conversationHistory = [
          { role: 'user', content: 'I search for the artifact' },
          { role: 'assistant', content: 'You have successfully found and completed the ancient artifact quest!' }
        ];

        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              single: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: mockCampaign, error: null })
              )
            })
          })
        });

        let result: any;
        service.detectMilestoneCompletion('campaign-1', 'act-1', 'milestone-1', conversationHistory)
          .subscribe(r => result = r);

        tick();

        expect(result.shouldComplete).toBe(true);
        expect(result.nextMilestone).toBe('milestone-2');
        expect(result.nextAct).toBe('act-1');
      }));

      it('should not detect completion without proper keywords', fakeAsync(() => {
        const conversationHistory = [
          { role: 'user', content: 'I look around' },
          { role: 'assistant', content: 'You see nothing of interest' }
        ];

        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              single: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: mockCampaign, error: null })
              )
            })
          })
        });

        let result: any;
        service.detectMilestoneCompletion('campaign-1', 'act-1', 'milestone-1', conversationHistory)
          .subscribe(r => result = r);

        tick();

        expect(result.shouldComplete).toBe(false);
      }));

      it('should advance to next act when current act is completed', fakeAsync(() => {
        const conversationHistory = [
          { role: 'assistant', content: 'You have successfully completed defeating the guardian!' }
        ];

        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              single: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: mockCampaign, error: null })
              )
            })
          })
        });

        let result: any;
        service.detectMilestoneCompletion('campaign-1', 'act-1', 'milestone-2', conversationHistory)
          .subscribe(r => result = r);

        tick();

        expect(result.shouldComplete).toBe(true);
        expect(result.nextMilestone).toBe('milestone-3');
        expect(result.nextAct).toBe('act-2');
      }));
    });

    describe('advanceProgress', () => {
      it('should advance progress to next milestone', fakeAsync(() => {
        const updatedProgress = {
          ...mockProgress,
          currentMilestone: 'milestone-2',
          completedMilestones: ['milestone-1'],
          lastPlayedAt: new Date()
        };

        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              maybeSingle: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: mockProgress, error: null })
              )
            })
          })
        });

        spyOn(service, 'updateCampaignProgress').and.returnValue(of(updatedProgress));

        let result: CampaignProgress | undefined;
        service.advanceProgress('user-1', 'campaign-1', 'milestone-1', 'act-1', 'milestone-2')
          .subscribe(r => result = r);

        tick();

        expect(result?.currentMilestone).toBe('milestone-2');
        expect(result?.completedMilestones).toContain('milestone-1');
      }));

      it('should handle advancing to next act', fakeAsync(() => {
        const updatedProgress = {
          ...mockProgress,
          currentAct: 'act-2',
          currentMilestone: 'milestone-3',
          completedMilestones: ['milestone-1', 'milestone-2'],
          lastPlayedAt: new Date()
        };

        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              maybeSingle: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: mockProgress, error: null })
              )
            })
          })
        });

        spyOn(service, 'updateCampaignProgress').and.returnValue(of(updatedProgress));

        let result: CampaignProgress | undefined;
        service.advanceProgress('user-1', 'campaign-1', 'milestone-2', 'act-2', 'milestone-3')
          .subscribe(r => result = r);

        tick();

        expect(result?.currentAct).toBe('act-2');
        expect(result?.currentMilestone).toBe('milestone-3');
        expect(result?.completedMilestones).toContain('milestone-2');
      }));
    });

    describe('validateAndRecoverProgress', () => {
      it('should validate correct progress data', fakeAsync(() => {
        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              single: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: mockCampaign, error: null })
              )
            })
          })
        });

        let result: CampaignProgress | undefined;
        service.validateAndRecoverProgress(mockProgress).subscribe(r => result = r);

        tick();

        expect(result).toEqual(mockProgress);
      }));

      it('should recover corrupted progress data', fakeAsync(() => {
        const corruptedProgress = {
          ...mockProgress,
          currentAct: 'invalid-act',
          currentMilestone: 'invalid-milestone',
          completedMilestones: ['invalid-milestone-1', 'milestone-1']
        };

        const recoveredProgress = {
          ...corruptedProgress,
          currentAct: 'act-1',
          currentMilestone: 'milestone-1',
          completedMilestones: ['milestone-1']
        };

        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              single: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: mockCampaign, error: null })
              )
            })
          })
        });

        spyOn(service, 'updateCampaignProgress').and.returnValue(of(recoveredProgress));

        let result: CampaignProgress | undefined;
        service.validateAndRecoverProgress(corruptedProgress).subscribe(r => result = r);

        tick();

        expect(result?.currentAct).toBe('act-1');
        expect(result?.currentMilestone).toBe('milestone-1');
        expect(result?.completedMilestones).toEqual(['milestone-1']);
      }));

      it('should throw error for unrecoverable corruption', fakeAsync(() => {
        const corruptedProgress = { ...mockProgress };
        const emptyCampaign = { ...mockCampaign, acts: [] };

        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              single: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: emptyCampaign, error: null })
              )
            })
          })
        });

        let error: any;
        service.validateAndRecoverProgress(corruptedProgress).subscribe({
          error: e => error = e
        });

        tick();

        expect(error).toBeDefined();
        expect(error.message).toContain('Cannot recover corrupted progress');
      }));
    });

    describe('synchronizeProgressWithGameState', () => {
      it('should synchronize progress with game state', fakeAsync(() => {
        const updatedProgress = {
          ...mockProgress,
          currentAct: 'act-2',
          currentMilestone: 'milestone-3',
          lastPlayedAt: new Date()
        };

        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              maybeSingle: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: mockProgress, error: null })
              )
            })
          })
        });

        spyOn(service, 'updateCampaignProgress').and.returnValue(of(updatedProgress));

        let result: CampaignProgress | undefined;
        service.synchronizeProgressWithGameState('user-1', 'campaign-1', 'act-2', 'milestone-3')
          .subscribe(r => result = r);

        tick();

        expect(result?.currentAct).toBe('act-2');
        expect(result?.currentMilestone).toBe('milestone-3');
      }));

      it('should create new progress if none exists', fakeAsync(() => {
        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              maybeSingle: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: null, error: null })
              )
            })
          })
        });

        spyOn(service, 'startCampaign').and.returnValue(of(mockProgress));

        let result: CampaignProgress | undefined;
        service.synchronizeProgressWithGameState('user-1', 'campaign-1', 'act-1', 'milestone-1')
          .subscribe(r => result = r);

        tick();

        expect(service.startCampaign).toHaveBeenCalledWith('user-1', 'campaign-1');
        expect(result).toEqual(mockProgress);
      }));
    });

    describe('getProgressRestorationData', () => {
      it('should return complete restoration data', fakeAsync(() => {
        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              maybeSingle: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: mockProgress, error: null })
              ),
              single: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: mockCampaign, error: null })
              )
            })
          })
        });

        let result: any;
        service.getProgressRestorationData('user-1', 'campaign-1').subscribe(r => result = r);

        tick();

        expect(result.progress).toEqual(mockProgress);
        expect(result.campaign).toEqual(mockCampaign);
        expect(result.currentActData).toEqual(mockCampaign.acts[0]);
        expect(result.currentMilestoneData).toEqual(mockCampaign.acts[0].milestones[0]);
      }));

      it('should throw error if progress not found', fakeAsync(() => {
        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              maybeSingle: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: null, error: null })
              ),
              single: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: mockCampaign, error: null })
              )
            })
          })
        });

        let error: any;
        service.getProgressRestorationData('user-1', 'campaign-1').subscribe({
          error: e => error = e
        });

        tick();

        expect(error).toBeDefined();
        expect(error.message).toContain('No progress found');
      }));
    });
  });
});