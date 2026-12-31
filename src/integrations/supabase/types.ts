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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          activity_date: string
          activity_type_id: string
          block_id: string | null
          created_at: string
          cultivation_unit_id: string | null
          farm_id: string
          id: string
          notes: string | null
          performed_by: string | null
          status: string
          updated_at: string
        }
        Insert: {
          activity_date?: string
          activity_type_id: string
          block_id?: string | null
          created_at?: string
          cultivation_unit_id?: string | null
          farm_id: string
          id?: string
          notes?: string | null
          performed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          activity_date?: string
          activity_type_id?: string
          block_id?: string | null
          created_at?: string
          cultivation_unit_id?: string | null
          farm_id?: string
          id?: string
          notes?: string | null
          performed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_activity_type_id_fkey"
            columns: ["activity_type_id"]
            isOneToOne: false
            referencedRelation: "activity_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_cultivation_unit_id_fkey"
            columns: ["cultivation_unit_id"]
            isOneToOne: false
            referencedRelation: "cultivation_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_inputs: {
        Row: {
          activity_id: string
          created_at: string
          id: string
          material_name: string
          notes: string | null
          quantity: number | null
          unit: string | null
        }
        Insert: {
          activity_id: string
          created_at?: string
          id?: string
          material_name: string
          notes?: string | null
          quantity?: number | null
          unit?: string | null
        }
        Update: {
          activity_id?: string
          created_at?: string
          id?: string
          material_name?: string
          notes?: string | null
          quantity?: number | null
          unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_inputs_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_types: {
        Row: {
          active: boolean
          category: string | null
          code: string
          created_at: string
          description: string | null
          id: string
          name: string
        }
        Insert: {
          active?: boolean
          category?: string | null
          code: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
        }
        Update: {
          active?: boolean
          category?: string | null
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      blocks: {
        Row: {
          area: number | null
          area_unit: string | null
          code: string
          created_at: string
          description: string | null
          farm_id: string
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          status: string
          updated_at: string
        }
        Insert: {
          area?: number | null
          area_unit?: string | null
          code: string
          created_at?: string
          description?: string | null
          farm_id: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name: string
          status?: string
          updated_at?: string
        }
        Update: {
          area?: number | null
          area_unit?: string | null
          code?: string
          created_at?: string
          description?: string | null
          farm_id?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      crop_batches: {
        Row: {
          actual_harvest_date: string | null
          batch_code: string
          created_at: string
          cultivation_unit_id: string
          current_quantity: number | null
          estimated_harvest_date: string | null
          id: string
          initial_quantity: number | null
          notes: string | null
          planting_date: string | null
          quantity_unit: string | null
          status: string
          updated_at: string
        }
        Insert: {
          actual_harvest_date?: string | null
          batch_code: string
          created_at?: string
          cultivation_unit_id: string
          current_quantity?: number | null
          estimated_harvest_date?: string | null
          id?: string
          initial_quantity?: number | null
          notes?: string | null
          planting_date?: string | null
          quantity_unit?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          actual_harvest_date?: string | null
          batch_code?: string
          created_at?: string
          cultivation_unit_id?: string
          current_quantity?: number | null
          estimated_harvest_date?: string | null
          id?: string
          initial_quantity?: number | null
          notes?: string | null
          planting_date?: string | null
          quantity_unit?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crop_batches_cultivation_unit_id_fkey"
            columns: ["cultivation_unit_id"]
            isOneToOne: false
            referencedRelation: "cultivation_units"
            referencedColumns: ["id"]
          },
        ]
      }
      cultivation_units: {
        Row: {
          area: number | null
          area_unit: string | null
          block_id: string
          code: string
          created_at: string
          description: string | null
          health_status: string
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          notes: string | null
          planting_date: string | null
          quantity: number
          quantity_unit: string | null
          species_id: string
          status: string
          unit_type: string
          updated_at: string
          variety_id: string | null
        }
        Insert: {
          area?: number | null
          area_unit?: string | null
          block_id: string
          code: string
          created_at?: string
          description?: string | null
          health_status?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name: string
          notes?: string | null
          planting_date?: string | null
          quantity?: number
          quantity_unit?: string | null
          species_id: string
          status?: string
          unit_type: string
          updated_at?: string
          variety_id?: string | null
        }
        Update: {
          area?: number | null
          area_unit?: string | null
          block_id?: string
          code?: string
          created_at?: string
          description?: string | null
          health_status?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          notes?: string | null
          planting_date?: string | null
          quantity?: number
          quantity_unit?: string | null
          species_id?: string
          status?: string
          unit_type?: string
          updated_at?: string
          variety_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cultivation_units_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cultivation_units_species_id_fkey"
            columns: ["species_id"]
            isOneToOne: false
            referencedRelation: "plant_species"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cultivation_units_variety_id_fkey"
            columns: ["variety_id"]
            isOneToOne: false
            referencedRelation: "plant_varieties"
            referencedColumns: ["id"]
          },
        ]
      }
      farms: {
        Row: {
          area_unit: string | null
          code: string
          created_at: string
          description: string | null
          id: string
          latitude: number | null
          location: string | null
          longitude: number | null
          name: string
          status: string
          total_area: number | null
          updated_at: string
        }
        Insert: {
          area_unit?: string | null
          code: string
          created_at?: string
          description?: string | null
          id?: string
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          name: string
          status?: string
          total_area?: number | null
          updated_at?: string
        }
        Update: {
          area_unit?: string | null
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          name?: string
          status?: string
          total_area?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      observations: {
        Row: {
          block_id: string | null
          created_at: string
          cultivation_unit_id: string | null
          farm_id: string
          health_status: string | null
          id: string
          notes: string | null
          observed_at: string
          observed_by: string | null
          severity: string | null
          symptom: string | null
        }
        Insert: {
          block_id?: string | null
          created_at?: string
          cultivation_unit_id?: string | null
          farm_id: string
          health_status?: string | null
          id?: string
          notes?: string | null
          observed_at?: string
          observed_by?: string | null
          severity?: string | null
          symptom?: string | null
        }
        Update: {
          block_id?: string | null
          created_at?: string
          cultivation_unit_id?: string | null
          farm_id?: string
          health_status?: string | null
          id?: string
          notes?: string | null
          observed_at?: string
          observed_by?: string | null
          severity?: string | null
          symptom?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "observations_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "observations_cultivation_unit_id_fkey"
            columns: ["cultivation_unit_id"]
            isOneToOne: false
            referencedRelation: "cultivation_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "observations_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "observations_observed_by_fkey"
            columns: ["observed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      photos: {
        Row: {
          activity_id: string | null
          block_id: string | null
          caption: string | null
          created_at: string
          cultivation_unit_id: string | null
          farm_id: string | null
          file_path: string
          id: string
          observation_id: string | null
          taken_at: string | null
          task_id: string | null
          uploaded_by: string | null
        }
        Insert: {
          activity_id?: string | null
          block_id?: string | null
          caption?: string | null
          created_at?: string
          cultivation_unit_id?: string | null
          farm_id?: string | null
          file_path: string
          id?: string
          observation_id?: string | null
          taken_at?: string | null
          task_id?: string | null
          uploaded_by?: string | null
        }
        Update: {
          activity_id?: string | null
          block_id?: string | null
          caption?: string | null
          created_at?: string
          cultivation_unit_id?: string | null
          farm_id?: string | null
          file_path?: string
          id?: string
          observation_id?: string | null
          taken_at?: string | null
          task_id?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "photos_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photos_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photos_cultivation_unit_id_fkey"
            columns: ["cultivation_unit_id"]
            isOneToOne: false
            referencedRelation: "cultivation_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photos_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photos_observation_id_fkey"
            columns: ["observation_id"]
            isOneToOne: false
            referencedRelation: "observations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photos_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plant_species: {
        Row: {
          active: boolean
          category: string | null
          code: string
          created_at: string
          description: string | null
          growth_type: string | null
          id: string
          name: string
          scientific_name: string | null
        }
        Insert: {
          active?: boolean
          category?: string | null
          code: string
          created_at?: string
          description?: string | null
          growth_type?: string | null
          id?: string
          name: string
          scientific_name?: string | null
        }
        Update: {
          active?: boolean
          category?: string | null
          code?: string
          created_at?: string
          description?: string | null
          growth_type?: string | null
          id?: string
          name?: string
          scientific_name?: string | null
        }
        Relationships: []
      }
      plant_varieties: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          name: string
          source: string | null
          species_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name: string
          source?: string | null
          species_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          source?: string | null
          species_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plant_varieties_species_id_fkey"
            columns: ["species_id"]
            isOneToOne: false
            referencedRelation: "plant_species"
            referencedColumns: ["id"]
          },
        ]
      }
      plants: {
        Row: {
          created_at: string
          cultivation_unit_id: string
          height: number | null
          height_unit: string | null
          id: string
          notes: string | null
          origin: string | null
          plant_code: string
          planting_date: string | null
          productive_status: string | null
          trunk_circumference: number | null
          trunk_unit: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          cultivation_unit_id: string
          height?: number | null
          height_unit?: string | null
          id?: string
          notes?: string | null
          origin?: string | null
          plant_code: string
          planting_date?: string | null
          productive_status?: string | null
          trunk_circumference?: number | null
          trunk_unit?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          cultivation_unit_id?: string
          height?: number | null
          height_unit?: string | null
          id?: string
          notes?: string | null
          origin?: string | null
          plant_code?: string
          planting_date?: string | null
          productive_status?: string | null
          trunk_circumference?: number | null
          trunk_unit?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plants_cultivation_unit_id_fkey"
            columns: ["cultivation_unit_id"]
            isOneToOne: true
            referencedRelation: "cultivation_units"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active: boolean
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          role: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          role?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          assigned_to: string | null
          block_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          cultivation_unit_id: string | null
          description: string | null
          due_date: string | null
          farm_id: string
          id: string
          priority: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          block_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          cultivation_unit_id?: string | null
          description?: string | null
          due_date?: string | null
          farm_id: string
          id?: string
          priority?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          block_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          cultivation_unit_id?: string | null
          description?: string | null
          due_date?: string | null
          farm_id?: string
          id?: string
          priority?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_cultivation_unit_id_fkey"
            columns: ["cultivation_unit_id"]
            isOneToOne: false
            referencedRelation: "cultivation_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_role_name: { Args: never; Returns: string }
      has_min_role: { Args: { _roles: string[] }; Returns: boolean }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
