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
    PostgrestVersion: '12.0.1'
  }
  public: {
    Tables: {
      AppData: {
        Row: {
          created_at: string
          description: string | null
          id: number
          key: string
          last_edit: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: number
          key?: string
          last_edit?: string
          value?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: number
          key?: string
          last_edit?: string
          value?: string
        }
        Relationships: []
      }
      AppSecrets: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      AudioTemplates: {
        Row: {
          created_at: string
          id: number
          text: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          text: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: number
          text?: string
          user_id?: string | null
        }
        Relationships: []
      }
      CafeCards: {
        Row: {
          created_at: string
          id: number
          order_id: number | null
          price: number
          purchase_group_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          order_id?: number | null
          price: number
          purchase_group_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: number
          order_id?: number | null
          price?: number
          purchase_group_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'CafeCards_order_id_fkey'
            columns: ['order_id']
            isOneToOne: false
            referencedRelation: 'Orders'
            referencedColumns: ['id']
          },
        ]
      }
      Expense: {
        Row: {
          comment: string | null
          created_at: string
          id: number
          price: number
          purchase_date: string
          revenue_stream_id: number | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: number
          price: number
          purchase_date?: string
          revenue_stream_id?: number | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: number
          price?: number
          purchase_date?: string
          revenue_stream_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'Expense_revenue_stream_id_fkey'
            columns: ['revenue_stream_id']
            isOneToOne: false
            referencedRelation: 'RevenueStreams'
            referencedColumns: ['id']
          },
        ]
      }
      Inventory: {
        Row: {
          category: string
          comment: string | null
          created_at: string
          deleted: boolean
          id: number
          name: string
          quantity: number
          unit: string
          warning: number | null
        }
        ComputedFields: never
        Insert: {
          category: string
          comment?: string | null
          created_at?: string
          deleted?: boolean
          id?: number
          name: string
          quantity?: number
          unit: string
          warning?: number | null
        }
        Update: {
          category?: string
          comment?: string | null
          created_at?: string
          deleted?: boolean
          id?: number
          name?: string
          quantity?: number
          unit?: string
          warning?: number | null
        }
        Relationships: []
      }
      InventoryCategories: {
        Row: {
          category: string
          created_at: string
          id: number
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: number
        }
        Update: {
          category?: string
          created_at?: string
          id?: number
        }
        Relationships: []
      }
      OrderItems: {
        Row: {
          comment: string | null
          created_at: string
          extras: Json[]
          finished: boolean
          id: number
          option: Json | null
          order_id: number
          order_price: number
          product_id: number
          product_name: string
          quantity: number
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          extras?: Json[]
          finished?: boolean
          id?: number
          option?: Json | null
          order_id: number
          order_price: number
          product_id: number
          product_name: string
          quantity: number
        }
        Update: {
          comment?: string | null
          created_at?: string
          extras?: Json[]
          finished?: boolean
          id?: number
          option?: Json | null
          order_id?: number
          order_price?: number
          product_id?: number
          product_name?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: 'public_OrderItems_order_id_fkey'
            columns: ['order_id']
            isOneToOne: false
            referencedRelation: 'Orders'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'public_OrderItems_product_id_fkey'
            columns: ['product_id']
            isOneToOne: false
            referencedRelation: 'Products'
            referencedColumns: ['id']
          },
        ]
      }
      Orders: {
        Row: {
          categories: string[]
          checkout_id: string | null
          comment: string | null
          created_at: string
          custom_price: boolean
          customer_name: string | null
          fee_amount: number | null
          id: number
          order_number: string
          payment_method: string
          price: number
          product_ids: string[]
          revenue_stream_id: number | null
          status: Database['public']['Enums']['order_status']
          table_number: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          categories: string[]
          checkout_id?: string | null
          comment?: string | null
          created_at?: string
          custom_price?: boolean
          customer_name?: string | null
          fee_amount?: number | null
          id?: number
          order_number?: string
          payment_method: string
          price: number
          product_ids: string[]
          revenue_stream_id?: number | null
          status: Database['public']['Enums']['order_status']
          table_number?: string | null
          user_id?: string | null
        }
        Update: {
          categories?: string[]
          checkout_id?: string | null
          comment?: string | null
          created_at?: string
          custom_price?: boolean
          customer_name?: string | null
          fee_amount?: number | null
          id?: number
          order_number?: string
          payment_method?: string
          price?: number
          product_ids?: string[]
          revenue_stream_id?: number | null
          status?: Database['public']['Enums']['order_status']
          table_number?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'Orders_revenue_stream_id_fkey'
            columns: ['revenue_stream_id']
            isOneToOne: false
            referencedRelation: 'RevenueStreams'
            referencedColumns: ['id']
          },
        ]
      }
      Printers: {
        Row: {
          categories: string[]
          created_at: string
          id: number
          ip: string
          name: string
          port: string
          print_for: string[]
        }
        ComputedFields: never
        Insert: {
          categories: string[]
          created_at?: string
          id?: number
          ip: string
          name: string
          port: string
          print_for?: string[]
        }
        Update: {
          categories?: string[]
          created_at?: string
          id?: number
          ip?: string
          name?: string
          port?: string
          print_for?: string[]
        }
        Relationships: []
      }
      ProductCategories: {
        Row: {
          category: string
          color: string | null
          created_at: string
          id: number
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          category: string
          color?: string | null
          created_at?: string
          id?: number
          sort_order?: number | null
        }
        Update: {
          category?: string
          color?: string | null
          created_at?: string
          id?: number
          sort_order?: number | null
        }
        Relationships: []
      }
      Products: {
        Row: {
          advertisement: boolean
          category: string
          consumption: Json[] | null
          created_at: string
          deleted: boolean | null
          description: string | null
          extras: Json[]
          id: number
          image: string | null
          images: string[] | null
          is_cafe_card: boolean
          menu_split_options: boolean
          method: string | null
          name: string
          only_advertisement_screen: boolean
          options: Json[]
          paused: boolean
          price: number
          short_description: string | null
          show_consumption: boolean
          show_on_menu: boolean
          show_stock_colors: boolean
          show_stock_menu: boolean
          stock: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          advertisement?: boolean
          category: string
          consumption?: Json[] | null
          created_at?: string
          deleted?: boolean | null
          description?: string | null
          extras?: Json[]
          id?: number
          image?: string | null
          images?: string[] | null
          is_cafe_card?: boolean
          menu_split_options?: boolean
          method?: string | null
          name: string
          only_advertisement_screen?: boolean
          options?: Json[]
          paused?: boolean
          price: number
          short_description?: string | null
          show_consumption?: boolean
          show_on_menu?: boolean
          show_stock_colors?: boolean
          show_stock_menu?: boolean
          stock?: number | null
          user_id?: string | null
        }
        Update: {
          advertisement?: boolean
          category?: string
          consumption?: Json[] | null
          created_at?: string
          deleted?: boolean | null
          description?: string | null
          extras?: Json[]
          id?: number
          image?: string | null
          images?: string[] | null
          is_cafe_card?: boolean
          menu_split_options?: boolean
          method?: string | null
          name?: string
          only_advertisement_screen?: boolean
          options?: Json[]
          paused?: boolean
          price?: number
          short_description?: string | null
          show_consumption?: boolean
          show_on_menu?: boolean
          show_stock_colors?: boolean
          show_stock_menu?: boolean
          stock?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      Profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          role: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          role?: string | null
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          role?: string | null
        }
        Relationships: []
      }
      RevenueStreams: {
        Row: {
          active: boolean | null
          color: string | null
          created_at: string
          description: string | null
          icon: string | null
          id: number
          is_default: boolean | null
          name: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: never
          is_default?: boolean | null
          name: string
          user_id?: string | null
        }
        Update: {
          active?: boolean | null
          color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: never
          is_default?: boolean | null
          name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      Test: {
        Row: {
          age: number | null
          created_at: string
          id: number
          info: Json | null
          name: string | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          created_at?: string
          id?: number
          info?: Json | null
          name?: string | null
        }
        Update: {
          age?: number | null
          created_at?: string
          id?: number
          info?: Json | null
          name?: string | null
        }
        Relationships: []
      }
      TtsAudio: {
        Row: {
          bytes: number | null
          chars: number
          content_type: string
          created_at: string
          id: string
          kind: string
          last_played_at: string | null
          model: string
          order_number: number | null
          pinned: boolean
          play_count: number
          storage_path: string
          text: string
          voice: string
        }
        ComputedFields: never
        Insert: {
          bytes?: number | null
          chars: number
          content_type?: string
          created_at?: string
          id: string
          kind?: string
          last_played_at?: string | null
          model: string
          order_number?: number | null
          pinned?: boolean
          play_count?: number
          storage_path: string
          text: string
          voice: string
        }
        Update: {
          bytes?: number | null
          chars?: number
          content_type?: string
          created_at?: string
          id?: string
          kind?: string
          last_played_at?: string | null
          model?: string
          order_number?: number | null
          pinned?: boolean
          play_count?: number
          storage_path?: string
          text?: string
          voice?: string
        }
        Relationships: []
      }
      UserActions: {
        Row: {
          action: NonNullable<Json>
          created_at: string
          email: string
          id: number
          name: string | null
          short_description: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: NonNullable<Json>
          created_at?: string
          email: string
          id?: number
          name?: string | null
          short_description: string
          user_id?: string | null
        }
        Update: {
          action?: NonNullable<Json>
          created_at?: string
          email?: string
          id?: number
          name?: string | null
          short_description?: string
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_user: { Args: { user_id: string }; Returns: undefined }
      get_all_table_definitions: {
        Args: Record<PropertyKey, never>
        Returns: {
          column_default: string
          column_name: string
          constraint_name: string
          constraint_type: string
          data_type: string
          is_nullable: string
          table_name: string
        }[]
      }
      get_auth_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          id: string
          raw_user_meta_data: Json
        }[]
      }
      get_next_order_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      update_product_stock: {
        Args: { product_id: number; quantity: number }
        Returns: boolean
      }
      update_single_user: {
        Args: { name: string; user_id: string; user_role: string }
        Returns: undefined
      }
    }
    Enums: {
      order_status: 'waiting' | 'processing' | 'ready' | 'finished'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      order_status: ['waiting', 'processing', 'ready', 'finished'],
    },
  },
} as const
