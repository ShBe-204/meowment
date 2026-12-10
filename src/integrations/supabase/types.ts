export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          author_id: string | null
          category: string
          created_at: string
          description: string
          id: string
          location: string
          notes: string
          preferred_month: string | null
          request_key: string
          scheduled_date: string | null
          scheduled_time: string | null
          space_id: string
          status: string
          title: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          category?: string
          created_at?: string
          description?: string
          id?: string
          location?: string
          notes?: string
          preferred_month?: string | null
          request_key: string
          scheduled_date?: string | null
          scheduled_time?: string | null
          space_id: string
          status?: string
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          author_id?: string | null
          category?: string
          created_at?: string
          description?: string
          id?: string
          location?: string
          notes?: string
          preferred_month?: string | null
          request_key?: string
          scheduled_date?: string | null
          scheduled_time?: string | null
          space_id?: string
          status?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "activities_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "space_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_links: {
        Row: {
          activity_id: string
          id: string
          sort_order: number
          url: string
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          id?: string
          sort_order?: number
          url: string
        }
        Update: {
          activity_id?: string
          id?: string
          sort_order?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_links_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string
          id: string
          revoked_at: string | null
          space_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          revoked_at?: string | null
          space_id: string
          token_hash: string
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          revoked_at?: string | null
          space_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_members: {
        Row: {
          bio: string
          cat: string
          heart: string
          id: string
          joined_at: string
          last_seen_at: string
          nickname: string
          space_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bio?: string
          cat: string
          heart: string
          id?: string
          joined_at?: string
          last_seen_at?: string
          nickname: string
          space_id: string
          user_id: string
        }
        Update: {
          bio?: string
          cat?: string
          heart?: string
          id?: string
          joined_at?: string
          last_seen_at?: string
          nickname?: string
          space_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_members_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces: {
        Row: {
          created_at: string
          description: string
          id: string
          milestone_date: string | null
          name: string
          owner_id: string
          request_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          milestone_date?: string | null
          name: string
          owner_id: string
          request_key: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          milestone_date?: string | null
          name?: string
          owner_id?: string
          request_key?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          created_at: string
          last_space_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          last_space_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          last_space_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_settings_last_space_id_fkey"
            columns: ["last_space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_activity: {
        Args: { p_activity: Json; p_request_key: string; p_space_id: string }
        Returns: string
      }
      create_invitation: { Args: { p_space_id: string }; Returns: Json }
      create_space: {
        Args: {
          p_bio: string
          p_cat: string
          p_description: string
          p_heart: string
          p_milestone_date: string
          p_name: string
          p_nickname: string
          p_request_key: string
        }
        Returns: string
      }
      delete_activity: { Args: { p_activity_id: string }; Returns: undefined }
      delete_my_data: { Args: Record<PropertyKey, never>; Returns: undefined }
      delete_space: { Args: { p_space_id: string }; Returns: undefined }
      get_session: { Args: Record<PropertyKey, never>; Returns: Json }
      get_space: { Args: { p_space_id: string }; Returns: Json }
      inspect_invitation: { Args: { p_token: string }; Returns: Json }
      join_space: {
        Args: {
          p_bio: string
          p_cat: string
          p_heart: string
          p_nickname: string
          p_token: string
        }
        Returns: Json
      }
      mark_space_seen: { Args: { p_space_id: string }; Returns: undefined }
      meow_check_profile: {
        Args: { p_cat: string; p_heart: string }
        Returns: undefined
      }
      meow_date: { Args: { p: string }; Returns: string }
      meow_hash: { Args: { p: string }; Returns: string }
      meow_links: { Args: { p: Json }; Returns: string[] }
      meow_member: {
        Args: { p_owner_only?: boolean; p_space_id: string }
        Returns: string
      }
      meow_month: { Args: { p: string }; Returns: string }
      meow_request_key: { Args: { p: string }; Returns: string }
      meow_text: {
        Args: {
          p: string
          p_label: string
          p_max: number
          p_required?: boolean
        }
        Returns: string
      }
      meow_time: { Args: { p: string }; Returns: string }
      meow_uid: { Args: Record<PropertyKey, never>; Returns: string }
      meow_valid_invitation: { Args: { p_token: string }; Returns: string }
      owned_space_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      remove_member: { Args: { p_member_id: string }; Returns: undefined }
      revoke_invitation: {
        Args: { p_invitation_id: string }
        Returns: undefined
      }
      select_space: { Args: { p_space_id: string }; Returns: undefined }
      update_activity: {
        Args: { p_activity_id: string; p_changes: Json; p_version: number }
        Returns: undefined
      }
      update_profile: {
        Args: {
          p_bio: string
          p_cat: string
          p_heart: string
          p_nickname: string
          p_space_id: string
        }
        Returns: undefined
      }
      update_space: {
        Args: {
          p_description: string
          p_milestone_date: string
          p_name: string
          p_space_id: string
        }
        Returns: undefined
      }
      user_space_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
