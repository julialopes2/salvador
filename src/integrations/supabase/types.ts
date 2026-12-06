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
      analytics_events: {
        Row: {
          anonymous_session_id: string
          created_at: string
          event_metadata: NonNullable<Json>
          event_name: string
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          anonymous_session_id: string
          created_at?: string
          event_metadata?: NonNullable<Json>
          event_name: string
          id?: string
          user_id?: string | null
        }
        Update: {
          anonymous_session_id?: string
          created_at?: string
          event_metadata?: NonNullable<Json>
          event_name?: string
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analytics_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      itineraries: {
        Row: {
          created_at: string
          generation_status: Database["public"]["Enums"]["generation_status"]
          id: string
          preferences_id: string | null
          preview_content: Json | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          generation_status?: Database["public"]["Enums"]["generation_status"]
          id?: string
          preferences_id?: string | null
          preview_content?: Json | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          generation_status?: Database["public"]["Enums"]["generation_status"]
          id?: string
          preferences_id?: string | null
          preview_content?: Json | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "itineraries_preferences_id_fkey"
            columns: ["preferences_id"]
            isOneToOne: false
            referencedRelation: "travel_preferences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itineraries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      itinerary_contents: {
        Row: {
          cost_estimate: Json | null
          created_at: string
          details: Json | null
          full_content: NonNullable<Json>
          itinerary_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_estimate?: Json | null
          created_at?: string
          details?: Json | null
          full_content: NonNullable<Json>
          itinerary_id: string
          updated_at?: string
        }
        Update: {
          cost_estimate?: Json | null
          created_at?: string
          details?: Json | null
          full_content?: NonNullable<Json>
          itinerary_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "itinerary_contents_itinerary_id_fkey"
            columns: ["itinerary_id"]
            isOneToOne: true
            referencedRelation: "itineraries"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string
          id: string
          itinerary_id: string
          paid_at: string | null
          payment_provider: string
          provider_payment_id: string
          status: Database["public"]["Enums"]["payment_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          created_at?: string
          currency?: string
          id?: string
          itinerary_id: string
          paid_at?: string | null
          payment_provider: string
          provider_payment_id: string
          status?: Database["public"]["Enums"]["payment_status"]
          user_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          currency?: string
          id?: string
          itinerary_id?: string
          paid_at?: string | null
          payment_provider?: string
          provider_payment_id?: string
          status?: Database["public"]["Enums"]["payment_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_itinerary_id_fkey"
            columns: ["itinerary_id"]
            isOneToOne: false
            referencedRelation: "itineraries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          preferred_language: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          preferred_language?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          preferred_language?: string
          updated_at?: string
        }
        Relationships: []
      }
      risk_areas: {
        Row: {
          area_name: string
          created_at: string
          description: string | null
          geometry: Json | null
          id: string
          is_published: boolean
          last_verified_at: string | null
          latitude: number | null
          longitude: number | null
          reference_date: string | null
          risk_level: Database["public"]["Enums"]["risk_level"] | null
          safety_recommendations: string | null
          source_name: string | null
          source_url: string | null
          time_period: Database["public"]["Enums"]["time_period"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_name: string
          created_at?: string
          description?: string | null
          geometry?: Json | null
          id?: string
          is_published?: boolean
          last_verified_at?: string | null
          latitude?: number | null
          longitude?: number | null
          reference_date?: string | null
          risk_level?: Database["public"]["Enums"]["risk_level"] | null
          safety_recommendations?: string | null
          source_name?: string | null
          source_url?: string | null
          time_period?: Database["public"]["Enums"]["time_period"]
          updated_at?: string
        }
        Update: {
          area_name?: string
          created_at?: string
          description?: string | null
          geometry?: Json | null
          id?: string
          is_published?: boolean
          last_verified_at?: string | null
          latitude?: number | null
          longitude?: number | null
          reference_date?: string | null
          risk_level?: Database["public"]["Enums"]["risk_level"] | null
          safety_recommendations?: string | null
          source_name?: string | null
          source_url?: string | null
          time_period?: Database["public"]["Enums"]["time_period"]
          updated_at?: string
        }
        Relationships: []
      }
      safety_alerts: {
        Row: {
          area_id: string | null
          category: string
          created_at: string
          description: string | null
          id: string
          is_published: boolean
          source_url: string | null
          title: string
          valid_from: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          category: string
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          source_url?: string | null
          title: string
          valid_from?: string
          valid_until?: string | null
        }
        Update: {
          area_id?: string | null
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          source_url?: string | null
          title?: string
          valid_from?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "safety_alerts_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "risk_areas"
            referencedColumns: ["id"]
          },
        ]
      }
      tourist_places: {
        Row: {
          address: string | null
          category: string
          contact: string | null
          created_at: string
          description: string | null
          id: string
          is_published: boolean
          last_verified_at: string | null
          latitude: number | null
          longitude: number | null
          name: string
          opening_hours: string | null
          source_url: string | null
          updated_at: string
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category: string
          contact?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          last_verified_at?: string | null
          latitude?: number | null
          longitude?: number | null
          name: string
          opening_hours?: string | null
          source_url?: string | null
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Update: {
          address?: string | null
          category?: string
          contact?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          last_verified_at?: string | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          opening_hours?: string | null
          source_url?: string | null
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Relationships: []
      }
      travel_preferences: {
        Row: {
          available_hours: string[]
          budget_brl: number
          created_at: string
          food_preferences: string[]
          id: string
          interests: string[]
          safety_preferences: NonNullable<Json>
          start_date: string
          starting_location: string | null
          transport_preferences: string[]
          traveler_profile: string
          travelers_count: number
          trip_duration: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          available_hours?: string[]
          budget_brl: number
          created_at?: string
          food_preferences?: string[]
          id?: string
          interests?: string[]
          safety_preferences?: NonNullable<Json>
          start_date: string
          starting_location?: string | null
          transport_preferences?: string[]
          traveler_profile: string
          travelers_count: number
          trip_duration: number
          user_id: string
        }
        Update: {
          available_hours?: string[]
          budget_brl?: number
          created_at?: string
          food_preferences?: string[]
          id?: string
          interests?: string[]
          safety_preferences?: NonNullable<Json>
          start_date?: string
          starting_location?: string | null
          transport_preferences?: string[]
          traveler_profile?: string
          travelers_count?: number
          trip_duration?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      sc_claim_ai_generation: { Args: { p_itinerary: string; p_user: string }; Returns: string }
    }
    Enums: {
      generation_status:
        | "awaiting_payment"
        | "awaiting_generation"
        | "generating"
        | "ready"
        | "failed"
      payment_status: "pending" | "paid" | "failed" | "cancelled" | "refunded"
      risk_level: "low" | "moderate" | "high" | "critical"
      time_period: "manha" | "tarde" | "noite" | "madrugada" | "dia_todo"
      verification_status: "unverified" | "pending" | "verified" | "rejected"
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
    Enums: {
      generation_status: [
        "awaiting_payment",
        "awaiting_generation",
        "generating",
        "ready",
        "failed",
      ],
      payment_status: ["pending", "paid", "failed", "cancelled", "refunded"],
      risk_level: ["low", "moderate", "high", "critical"],
      time_period: ["manha", "tarde", "noite", "madrugada", "dia_todo"],
      verification_status: ["unverified", "pending", "verified", "rejected"],
    },
  },
} as const
