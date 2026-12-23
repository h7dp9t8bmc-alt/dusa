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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      cycle_phases: {
        Row: {
          created_at: string
          cycle_id: string
          deload_every: number
          goal: string
          id: string
          position: number
          user_id: string
          weeks: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cycle_id: string
          deload_every: number
          goal: string
          id?: string
          position: number
          user_id?: string
          weeks: number
        }
        Update: {
          created_at?: string
          cycle_id?: string
          deload_every?: number
          goal?: string
          id?: string
          position?: number
          user_id?: string
          weeks?: number
        }
        Relationships: [
          {
            foreignKeyName: "cycle_phases_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "training_cycles"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      health_profiles: {
        Row: {
          complaints: string
          diagnoses: string
          updated_at: string
          user_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          complaints?: string
          diagnoses?: string
          updated_at?: string
          user_id?: string
          weight_kg?: number | null
        }
        Update: {
          complaints?: string
          diagnoses?: string
          updated_at?: string
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      plan_circuits: {
        Row: {
          created_at: string
          id: string
          plan_id: string
          round_rest_seconds: number
          rounds: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          plan_id: string
          round_rest_seconds?: number
          rounds?: number
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          plan_id?: string
          round_rest_seconds?: number
          rounds?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_circuits_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_days: {
        Row: {
          created_at: string
          day: string
          id: string
          plan_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          id?: string
          plan_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          day?: string
          id?: string
          plan_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_days_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_exercises: {
        Row: {
          circuit_id: string | null
          duration_minutes: number | null
          exercise_id: string
          id: string
          plan_id: string
          position: number
          rest_seconds: number | null
          superset_group: string | null
          target_reps: number
          target_sets: number
          target_weight: number
          user_id: string
          work_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          circuit_id?: string | null
          duration_minutes?: number | null
          exercise_id: string
          id?: string
          plan_id: string
          position?: number
          rest_seconds?: number | null
          superset_group?: string | null
          target_reps?: number
          target_sets?: number
          target_weight?: number
          user_id?: string
          work_seconds?: number | null
        }
        Update: {
          circuit_id?: string | null
          duration_minutes?: number | null
          exercise_id?: string
          id?: string
          plan_id?: string
          position?: number
          rest_seconds?: number | null
          superset_group?: string | null
          target_reps?: number
          target_sets?: number
          target_weight?: number
          user_id?: string
          work_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_exercises_circuit_fkey"
            columns: ["circuit_id", "plan_id"]
            isOneToOne: false
            referencedRelation: "plan_circuits"
            referencedColumns: ["id", "plan_id"]
          },
          {
            foreignKeyName: "plan_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_exercises_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          user_id?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      training_cycles: {
        Row: {
          created_at: string
          id: string
          name: string
          start_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          start_date: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          start_date?: string
          user_id?: string
        }
        Relationships: []
      }
      training_sets: {
        Row: {
          avg_heart_rate: number | null
          avg_watts: number | null
          cardio_zone: string | null
          circuit_id: string | null
          circuit_seconds: number | null
          completed_at: string
          distance_km: number | null
          duration_minutes: number | null
          exercise_id: string
          id: string
          reps: number
          set_number: number
          training_id: string
          user_id: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          avg_heart_rate?: number | null
          avg_watts?: number | null
          cardio_zone?: string | null
          circuit_id?: string | null
          circuit_seconds?: number | null
          completed_at?: string
          distance_km?: number | null
          duration_minutes?: number | null
          exercise_id: string
          id?: string
          reps?: number
          set_number: number
          training_id: string
          user_id?: string
          weight?: number
        }
        Update: {
          avg_heart_rate?: number | null
          avg_watts?: number | null
          cardio_zone?: string | null
          circuit_id?: string | null
          circuit_seconds?: number | null
          completed_at?: string
          distance_km?: number | null
          duration_minutes?: number | null
          exercise_id?: string
          id?: string
          reps?: number
          set_number?: number
          training_id?: string
          user_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "training_sets_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_sets_training_id_fkey"
            columns: ["training_id"]
            isOneToOne: false
            referencedRelation: "trainings"
            referencedColumns: ["id"]
          },
        ]
      }
      trainings: {
        Row: {
          finished_at: string | null
          id: string
          plan_id: string | null
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          finished_at?: string | null
          id?: string
          plan_id?: string | null
          started_at?: string
          user_id?: string
        }
        Update: {
          finished_at?: string | null
          id?: string
          plan_id?: string | null
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trainings_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      user_settings: {
        Row: {
          accent: string
          home_layout: NonNullable<Json>
          language: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accent?: string
          home_layout?: NonNullable<Json>
          language?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          accent?: string
          home_layout?: NonNullable<Json>
          language?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      import_training_plan: { Args: { document: Json }; Returns: string }
      overall_training_progress: {
        Args: Record<PropertyKey, never>
        Returns: {
          cardio_minutes: number
          reps: number
          sets: number
          started_at: string
          training_id: string
          volume: number
        }[]
      }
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
