export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          created_at?: string
          updated_at?: string
        }
      }
      character_classes: {
        Row: {
          id: string
          name: string
          description: string
          default_lora_model: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description: string
          default_lora_model: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string
          default_lora_model?: string
          created_at?: string
        }
      }
      campaigns: {
        Row: {
          id: string
          title: string
          description: string
          acts: any[] // JSONB
          created_at: string
        }
        Insert: {
          id?: string
          title: string
          description: string
          acts?: any[]
          created_at?: string
        }
        Update: {
          id?: string
          title?: string
          description?: string
          acts?: any[]
          created_at?: string
        }
      }
      characters: {
        Row: {
          id: string
          user_id: string
          name: string
          class_id: string
          trigger_token: string
          lora_model_path: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          class_id: string
          trigger_token: string
          lora_model_path: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          class_id?: string
          trigger_token?: string
          lora_model_path?: string
          created_at?: string
        }
      }
      campaign_progress: {
        Row: {
          id: string
          user_id: string
          campaign_id: string
          current_act: string
          current_milestone: string
          completed_milestones: any[] // JSONB
          started_at: string
          last_played_at: string
        }
        Insert: {
          id?: string
          user_id: string
          campaign_id: string
          current_act: string
          current_milestone: string
          completed_milestones?: any[]
          started_at?: string
          last_played_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          campaign_id?: string
          current_act?: string
          current_milestone?: string
          completed_milestones?: any[]
          started_at?: string
          last_played_at?: string
        }
      }
      game_states: {
        Row: {
          id: string
          user_id: string
          campaign_id: string
          character_id: string
          current_act: string
          current_milestone: string
          conversation_history: any[] // JSONB
          last_saved: string
        }
        Insert: {
          id?: string
          user_id: string
          campaign_id: string
          character_id: string
          current_act: string
          current_milestone: string
          conversation_history?: any[]
          last_saved?: string
        }
        Update: {
          id?: string
          user_id?: string
          campaign_id?: string
          character_id?: string
          current_act?: string
          current_milestone?: string
          conversation_history?: any[]
          last_saved?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}