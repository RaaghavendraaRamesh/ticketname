
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "events": {
                  Row: {
                    "artist": string,"category": string,"created_at": string,"description": string,"id": string,"layout": string | null,"organiser_id": string,"poster": string,"starts_at": string,"title": string,"venue": string
                  }
                  ComputedFields: never
                  Insert: {
                    "artist": string,"category"?: string,"created_at"?: string,"description": string,"id"?: string,"layout"?: string | null,"organiser_id": string,"poster": string,"starts_at": string,"title": string,"venue": string
                  }
                  Update: {
                    "artist"?: string,"category"?: string,"created_at"?: string,"description"?: string,"id"?: string,"layout"?: string | null,"organiser_id"?: string,"poster"?: string,"starts_at"?: string,"title"?: string,"venue"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_organiser_id_fkey"
      columns: ["organiser_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"layout_sections": {
                  Row: {
                    "layout": string,"row_seats": number,"seat_rows": number,"section": string,"tier": number
                  }
                  ComputedFields: never
                  Insert: {
                    "layout": string,"row_seats": number,"seat_rows": number,"section": string,"tier": number
                  }
                  Update: {
                    "layout"?: string,"row_seats"?: number,"seat_rows"?: number,"section"?: string,"tier"?: number
                  }
                  Relationships: [
                    
                  ]
                },"listings": {
                  Row: {
                    "created_at": string,"face_value_sen": number,"id": string,"price_sen": number,"seat_number": number | null,"seat_row": number | null,"section": string | null,"seller_id": string,"status": Database["public"]['Enums']["listing_status"],"ticket_id": string,"ticket_type_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"face_value_sen": number,"id"?: string,"price_sen": number,"seat_number"?: number | null,"seat_row"?: number | null,"section"?: string | null,"seller_id": string,"status"?: Database["public"]['Enums']["listing_status"],"ticket_id": string,"ticket_type_id": string
                  }
                  Update: {
                    "created_at"?: string,"face_value_sen"?: number,"id"?: string,"price_sen"?: number,"seat_number"?: number | null,"seat_row"?: number | null,"section"?: string | null,"seller_id"?: string,"status"?: Database["public"]['Enums']["listing_status"],"ticket_id"?: string,"ticket_type_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "listings_seller_id_fkey"
      columns: ["seller_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listings_ticket_id_ticket_type_id_face_value_sen_fkey"
      columns: ["ticket_id","ticket_type_id","face_value_sen"]
isOneToOne: false
      referencedRelation: "tickets"
      referencedColumns: ["id","ticket_type_id","face_value_sen"]
    },{
      foreignKeyName: "listings_ticket_type_id_fkey"
      columns: ["ticket_type_id"]
isOneToOne: false
      referencedRelation: "ticket_types"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "buyer_id": string,"created_at": string,"fee_sen": number,"id": string,"listing_id": string | null,"payment_method": Database["public"]['Enums']["payment_method"],"subtotal_sen": number,"total_sen": number
                  }
                  ComputedFields: never
                  Insert: {
                    "buyer_id": string,"created_at"?: string,"fee_sen": number,"id"?: string,"listing_id"?: string | null,"payment_method": Database["public"]['Enums']["payment_method"],"subtotal_sen": number,"total_sen"?: never
                  }
                  Update: {
                    "buyer_id"?: string,"created_at"?: string,"fee_sen"?: number,"id"?: string,"listing_id"?: string | null,"payment_method"?: Database["public"]['Enums']["payment_method"],"subtotal_sen"?: number,"total_sen"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_buyer_id_fkey"
      columns: ["buyer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_listing_id_fkey"
      columns: ["listing_id"]
isOneToOne: true
      referencedRelation: "listings"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "id": string,"name": string,"organiser_id": string | null,"role": Database["public"]['Enums']["user_role"]
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"name": string,"organiser_id"?: string | null,"role": Database["public"]['Enums']["user_role"]
                  }
                  Update: {
                    "id"?: string,"name"?: string,"organiser_id"?: string | null,"role"?: Database["public"]['Enums']["user_role"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_organiser_id_fkey"
      columns: ["organiser_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ticket_codes": {
                  Row: {
                    "cancelled_at": string | null,"code": string,"created_at": string,"holder_id": string,"id": string,"order_id": string,"ticket_id": string,"ticket_type_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancelled_at"?: string | null,"code"?: string,"created_at"?: string,"holder_id": string,"id"?: string,"order_id": string,"ticket_id": string,"ticket_type_id": string
                  }
                  Update: {
                    "cancelled_at"?: string | null,"code"?: string,"created_at"?: string,"holder_id"?: string,"id"?: string,"order_id"?: string,"ticket_id"?: string,"ticket_type_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ticket_codes_holder_id_fkey"
      columns: ["holder_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ticket_codes_order_id_fkey"
      columns: ["order_id"]
isOneToOne: true
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ticket_codes_ticket_id_fkey"
      columns: ["ticket_id"]
isOneToOne: false
      referencedRelation: "tickets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ticket_codes_ticket_type_id_fkey"
      columns: ["ticket_type_id"]
isOneToOne: false
      referencedRelation: "ticket_types"
      referencedColumns: ["id"]
    }
                  ]
                },"ticket_types": {
                  Row: {
                    "capacity": number,"event_id": string,"id": string,"name": string,"price_sen": number,"sold": number,"tier": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity": number,"event_id": string,"id"?: string,"name": string,"price_sen": number,"sold"?: number,"tier"?: number | null
                  }
                  Update: {
                    "capacity"?: number,"event_id"?: string,"id"?: string,"name"?: string,"price_sen"?: number,"sold"?: number,"tier"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ticket_types_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_stats"
      referencedColumns: ["event_id"]
    },{
      foreignKeyName: "ticket_types_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"tickets": {
                  Row: {
                    "created_at": string,"event_id": string,"face_value_sen": number,"id": string,"owner_id": string,"seat_number": number | null,"seat_row": number | null,"section": string | null,"status": Database["public"]['Enums']["ticket_status"],"ticket_type_id": string,"used_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_id": string,"face_value_sen": number,"id"?: string,"owner_id": string,"seat_number"?: number | null,"seat_row"?: number | null,"section"?: string | null,"status"?: Database["public"]['Enums']["ticket_status"],"ticket_type_id": string,"used_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"event_id"?: string,"face_value_sen"?: number,"id"?: string,"owner_id"?: string,"seat_number"?: number | null,"seat_row"?: number | null,"section"?: string | null,"status"?: Database["public"]['Enums']["ticket_status"],"ticket_type_id"?: string,"used_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tickets_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tickets_ticket_type_id_event_id_fkey"
      columns: ["ticket_type_id","event_id"]
isOneToOne: false
      referencedRelation: "ticket_types"
      referencedColumns: ["id","event_id"]
    }
                  ]
                }
          }
          Views: {
            "event_stats": {
                  Row: {
                    "capacity": number,"checked_in": number,"event_id": string,"resold": number | null,"revenue_sen": number,"sold": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "buy_listing":
{ Args: { "p_listing_id": string,"p_payment_method": Database["public"]['Enums']["payment_method"] }; Returns: string
                           },
"buy_ticket":
{ Args: { "p_payment_method": Database["public"]['Enums']["payment_method"],"p_price_sen": number,"p_row"?: number,"p_seat"?: number,"p_section"?: string,"p_ticket_type_id": string }; Returns: string
                           },
"cancel_listing":
{ Args: { "p_ticket_id": string }; Returns: undefined
                           },
"check_in":
{ Args: { "p_code": string,"p_event_id": string }; Returns: Json
                           },
"list_ticket":
{ Args: { "p_price_sen": number,"p_ticket_id": string }; Returns: string
                           },
"reset_demo":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"save_event":
{ Args: { "p_event": Json,"p_event_id": string,"p_types": Json }; Returns: string
                           },
"section_availability":
{ Args: { "p_event_id": string }; Returns: {
              "row_seats": number,"seat_rows": number,"section": string,"taken": number,"tier": number
            }[]
                           },
"taken_seats":
{ Args: { "p_event_id": string,"p_section": string }; Returns: {
              "seat_number": number,"seat_row": number
            }[]
                           }
          }
          Enums: {
            "listing_status": "open"|"sold"|"cancelled","payment_method": "fpx"|"card"|"ewallet","ticket_status": "active"|"listed"|"used"|"cancelled","user_role": "fan"|"organiser"|"staff"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "listing_status": ["open", "sold", "cancelled"],"payment_method": ["fpx", "card", "ewallet"],"ticket_status": ["active", "listed", "used", "cancelled"],"user_role": ["fan", "organiser", "staff"]
          }
        }
} as const
