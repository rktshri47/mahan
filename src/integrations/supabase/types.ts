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
      activity_log: {
        Row: {
          action: string
          actor_id: string | null
          actor_name: string | null
          actor_role: string | null
          amount: number | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_label: string | null
          entity_table: string
          id: string
          section: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_name?: string | null
          actor_role?: string | null
          amount?: number | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_label?: string | null
          entity_table: string
          id?: string
          section: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_name?: string | null
          actor_role?: string | null
          amount?: number | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_label?: string | null
          entity_table?: string
          id?: string
          section?: string
        }
        Relationships: []
      }
      blog_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      blog_post_categories: {
        Row: {
          category_id: string
          created_at: string
          id: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          post_id: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_blog_post_categories_category"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "blog_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_blog_post_categories_post"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_post_tags: {
        Row: {
          created_at: string
          id: string
          post_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          tag_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_blog_post_tags_post"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_blog_post_tags_tag"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "blog_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          author_id: string
          content: string
          created_at: string
          excerpt: string | null
          featured_image: string | null
          id: string
          meta_description: string | null
          meta_keywords: string | null
          published_at: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          content: string
          created_at?: string
          excerpt?: string | null
          featured_image?: string | null
          id?: string
          meta_description?: string | null
          meta_keywords?: string | null
          published_at?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string
          excerpt?: string | null
          featured_image?: string | null
          id?: string
          meta_description?: string | null
          meta_keywords?: string | null
          published_at?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      blog_tags: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      booking_advance_payments: {
        Row: {
          amount: number
          booking_id: string
          created_at: string
          id: string
          paid_at: string | null
          payment_method: string
          payment_status: string
          requested_at: string
          stripe_payment_intent_id: string | null
          transaction_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id: string
          created_at?: string
          id?: string
          paid_at?: string | null
          payment_method?: string
          payment_status?: string
          requested_at?: string
          stripe_payment_intent_id?: string | null
          transaction_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          booking_id?: string
          created_at?: string
          id?: string
          paid_at?: string | null
          payment_method?: string
          payment_status?: string
          requested_at?: string
          stripe_payment_intent_id?: string | null
          transaction_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_advance_payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_bills: {
        Row: {
          additional_charges: number | null
          additional_charges_description: string | null
          admin_discount: number | null
          advance_paid: number | null
          balance_due: number
          base_amount: number
          bill_notes: string | null
          bill_number: string
          booking_id: string
          created_at: string
          final_amount: number
          generated_at: string
          generated_by: string | null
          id: string
          pdf_url: string | null
          pro_member_discount: number | null
          tax_amount: number | null
          tax_percentage: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_charges?: number | null
          additional_charges_description?: string | null
          admin_discount?: number | null
          advance_paid?: number | null
          balance_due: number
          base_amount: number
          bill_notes?: string | null
          bill_number: string
          booking_id: string
          created_at?: string
          final_amount: number
          generated_at?: string
          generated_by?: string | null
          id?: string
          pdf_url?: string | null
          pro_member_discount?: number | null
          tax_amount?: number | null
          tax_percentage?: number | null
          updated_at?: string
        }
        Update: {
          additional_charges?: number | null
          additional_charges_description?: string | null
          admin_discount?: number | null
          advance_paid?: number | null
          balance_due?: number
          base_amount?: number
          bill_notes?: string | null
          bill_number?: string
          booking_id?: string
          created_at?: string
          final_amount?: number
          generated_at?: string
          generated_by?: string | null
          id?: string
          pdf_url?: string | null
          pro_member_discount?: number | null
          tax_amount?: number | null
          tax_percentage?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_bills_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_price_negotiations: {
        Row: {
          additional_charges: number | null
          additional_charges_description: string | null
          admin_notes: string | null
          admin_user_id: string | null
          booking_id: string
          created_at: string
          customer_confirmed: boolean | null
          customer_confirmed_at: string | null
          discount_amount: number | null
          id: string
          proposed_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_charges?: number | null
          additional_charges_description?: string | null
          admin_notes?: string | null
          admin_user_id?: string | null
          booking_id: string
          created_at?: string
          customer_confirmed?: boolean | null
          customer_confirmed_at?: string | null
          discount_amount?: number | null
          id?: string
          proposed_amount: number
          updated_at?: string
        }
        Update: {
          additional_charges?: number | null
          additional_charges_description?: string | null
          admin_notes?: string | null
          admin_user_id?: string | null
          booking_id?: string
          created_at?: string
          customer_confirmed?: boolean | null
          customer_confirmed_at?: string | null
          discount_amount?: number | null
          id?: string
          proposed_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_price_negotiations_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_refunds: {
        Row: {
          admin_notes: string | null
          bank_amount: number
          booking_id: string
          cancelled_by: string
          created_at: string
          credit_amount: number
          id: string
          late: boolean
          reason: string | null
          reference: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          bank_amount?: number
          booking_id: string
          cancelled_by: string
          created_at?: string
          credit_amount?: number
          id?: string
          late?: boolean
          reason?: string | null
          reference?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          bank_amount?: number
          booking_id?: string
          cancelled_by?: string
          created_at?: string
          credit_amount?: number
          id?: string
          late?: boolean
          reason?: string | null
          reference?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_refunds_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_reschedule_requests: {
        Row: {
          admin_notes: string | null
          booking_id: string
          created_at: string
          id: string
          new_date: string
          new_time: string
          note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          booking_id: string
          created_at?: string
          id?: string
          new_date: string
          new_time: string
          note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          booking_id?: string
          created_at?: string
          id?: string
          new_date?: string
          new_time?: string
          note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_reschedule_requests_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_status_history: {
        Row: {
          booking_id: string
          changed_by: string | null
          created_at: string
          id: string
          notes: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          changed_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          status: string
        }
        Update: {
          booking_id?: string
          changed_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_status_history_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          address: string
          admin_discount_amount: number | null
          admin_price_notes: string | null
          advance_amount: number | null
          advance_paid_at: string | null
          agreed_amount: number | null
          assigned_at: string | null
          assigned_by: string | null
          bill_generated_at: string | null
          booking_charge: number | null
          booking_charge_status: string | null
          booking_date: string
          booking_reference: string
          booking_time: string
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          city: string | null
          city_id: string | null
          commission_amount: number | null
          commission_deducted_at: string | null
          commission_status: string
          completed_at: string | null
          completion_notes: string | null
          completion_photos: Json | null
          created_at: string
          customer_email: string
          customer_name: string
          customer_phone: string
          customer_rating: number | null
          customer_review: string | null
          final_amount_due: number | null
          id: string
          is_pro_member: boolean | null
          payment_confirmed_at: string | null
          payment_confirmed_by: string | null
          payment_method: string | null
          payment_status: string | null
          postal_code: string | null
          price_negotiation_completed: boolean | null
          price_negotiation_completed_at: string | null
          provider_id: string | null
          service_id: string | null
          service_type: string
          special_requirements: string | null
          started_at: string | null
          state: string | null
          status: string
          sub_service_id: string | null
          total_amount: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          admin_discount_amount?: number | null
          admin_price_notes?: string | null
          advance_amount?: number | null
          advance_paid_at?: string | null
          agreed_amount?: number | null
          assigned_at?: string | null
          assigned_by?: string | null
          bill_generated_at?: string | null
          booking_charge?: number | null
          booking_charge_status?: string | null
          booking_date: string
          booking_reference?: string
          booking_time: string
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          city?: string | null
          city_id?: string | null
          commission_amount?: number | null
          commission_deducted_at?: string | null
          commission_status?: string
          completed_at?: string | null
          completion_notes?: string | null
          completion_photos?: Json | null
          created_at?: string
          customer_email: string
          customer_name: string
          customer_phone: string
          customer_rating?: number | null
          customer_review?: string | null
          final_amount_due?: number | null
          id?: string
          is_pro_member?: boolean | null
          payment_confirmed_at?: string | null
          payment_confirmed_by?: string | null
          payment_method?: string | null
          payment_status?: string | null
          postal_code?: string | null
          price_negotiation_completed?: boolean | null
          price_negotiation_completed_at?: string | null
          provider_id?: string | null
          service_id?: string | null
          service_type: string
          special_requirements?: string | null
          started_at?: string | null
          state?: string | null
          status?: string
          sub_service_id?: string | null
          total_amount?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          admin_discount_amount?: number | null
          admin_price_notes?: string | null
          advance_amount?: number | null
          advance_paid_at?: string | null
          agreed_amount?: number | null
          assigned_at?: string | null
          assigned_by?: string | null
          bill_generated_at?: string | null
          booking_charge?: number | null
          booking_charge_status?: string | null
          booking_date?: string
          booking_reference?: string
          booking_time?: string
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          city?: string | null
          city_id?: string | null
          commission_amount?: number | null
          commission_deducted_at?: string | null
          commission_status?: string
          completed_at?: string | null
          completion_notes?: string | null
          completion_photos?: Json | null
          created_at?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string
          customer_rating?: number | null
          customer_review?: string | null
          final_amount_due?: number | null
          id?: string
          is_pro_member?: boolean | null
          payment_confirmed_at?: string | null
          payment_confirmed_by?: string | null
          payment_method?: string | null
          payment_status?: string | null
          postal_code?: string | null
          price_negotiation_completed?: boolean | null
          price_negotiation_completed_at?: string | null
          provider_id?: string | null
          service_id?: string | null
          service_type?: string
          special_requirements?: string | null
          started_at?: string | null
          state?: string | null
          status?: string
          sub_service_id?: string | null
          total_amount?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "service_cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_sub_service_id_fkey"
            columns: ["sub_service_id"]
            isOneToOne: false
            referencedRelation: "available_sub_services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_sub_service_id_fkey"
            columns: ["sub_service_id"]
            isOneToOne: false
            referencedRelation: "sub_services"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_wallet_ledger: {
        Row: {
          amount: number
          balance_after: number
          balance_before: number
          booking_id: string | null
          created_at: string
          created_by: string | null
          entry_type: string
          id: string
          notes: string | null
          reference: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          balance_before: number
          booking_id?: string | null
          created_at?: string
          created_by?: string | null
          entry_type: string
          id?: string
          notes?: string | null
          reference?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          balance_before?: number
          booking_id?: string | null
          created_at?: string
          created_by?: string | null
          entry_type?: string
          id?: string
          notes?: string | null
          reference?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_wallet_ledger_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_wallets: {
        Row: {
          balance: number
          created_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          booking_id: string
          created_at: string
          id: string
          paid_at: string | null
          payment_method: string
          payment_status: string
          purpose: string
          stripe_session_id: string | null
          transaction_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id: string
          created_at?: string
          id?: string
          paid_at?: string | null
          payment_method?: string
          payment_status?: string
          purpose?: string
          stripe_session_id?: string | null
          transaction_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          booking_id?: string
          created_at?: string
          id?: string
          paid_at?: string | null
          payment_method?: string
          payment_status?: string
          purpose?: string
          stripe_session_id?: string | null
          transaction_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      phone_verifications: {
        Row: {
          attempts: number
          code: string
          created_at: string
          expires_at: string
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code: string
          created_at?: string
          expires_at: string
          phone: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          code?: string
          created_at?: string
          expires_at?: string
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          created_at: string
          id: boolean
          large_amount_limit: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: boolean
          large_amount_limit?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          id?: boolean
          large_amount_limit?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          default_address_id: string | null
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          phone_last_verification_attempt_at: string | null
          phone_verification_attempts: number | null
          phone_verification_code: string | null
          phone_verification_expires_at: string | null
          phone_verified: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_address_id?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          phone_last_verification_attempt_at?: string | null
          phone_verification_attempts?: number | null
          phone_verification_code?: string | null
          phone_verification_expires_at?: string | null
          phone_verified?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          default_address_id?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          phone_last_verification_attempt_at?: string | null
          phone_verification_attempts?: number | null
          phone_verification_code?: string | null
          phone_verification_expires_at?: string | null
          phone_verified?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_default_address_id_fkey"
            columns: ["default_address_id"]
            isOneToOne: false
            referencedRelation: "user_addresses"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_availability: {
        Row: {
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          is_available: boolean
          provider_id: string
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          is_available?: boolean
          provider_id: string
          start_time: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          is_available?: boolean
          provider_id?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_availability_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_kyc_documents: {
        Row: {
          admin_notes: string | null
          created_at: string
          file_name: string
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          storage_path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          created_at?: string
          file_name: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          storage_path: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          file_name?: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          storage_path?: string
          user_id?: string
        }
        Relationships: []
      }
      provider_payout_accounts: {
        Row: {
          account_holder_name: string
          account_number: string | null
          admin_notes: string | null
          bank_name: string | null
          created_at: string
          ifsc: string | null
          provider_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          upi_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_holder_name: string
          account_number?: string | null
          admin_notes?: string | null
          bank_name?: string | null
          created_at?: string
          ifsc?: string | null
          provider_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          upi_id?: string | null
        }
        Update: {
          account_holder_name?: string
          account_number?: string | null
          admin_notes?: string | null
          bank_name?: string | null
          created_at?: string
          ifsc?: string | null
          provider_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          upi_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "provider_payout_accounts_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: true
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_recommendations: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          note: string | null
          provider_id: string
          recommendation: string
          recommended_by: string
          recommender_name: string | null
          recommender_role: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          note?: string | null
          provider_id: string
          recommendation: string
          recommended_by: string
          recommender_name?: string | null
          recommender_role?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          note?: string | null
          provider_id?: string
          recommendation?: string
          recommended_by?: string
          recommender_name?: string | null
          recommender_role?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_recommendations_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_service_areas: {
        Row: {
          area_name: string
          area_type: string
          coordinates: Json | null
          created_at: string
          id: string
          is_active: boolean
          provider_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_name: string
          area_type?: string
          coordinates?: Json | null
          created_at?: string
          id?: string
          is_active?: boolean
          provider_id: string
          updated_at?: string
        }
        Update: {
          area_name?: string
          area_type?: string
          coordinates?: Json | null
          created_at?: string
          id?: string
          is_active?: boolean
          provider_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_service_areas_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_services: {
        Row: {
          created_at: string
          custom_pricing: string | null
          id: string
          is_active: boolean
          provider_id: string
          service_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custom_pricing?: string | null
          id?: string
          is_active?: boolean
          provider_id: string
          service_id: string
        }
        Update: {
          created_at?: string
          custom_pricing?: string | null
          id?: string
          is_active?: boolean
          provider_id?: string
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_services_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_wallets: {
        Row: {
          balance: number
          created_at: string
          last_transaction_at: string | null
          min_balance_override: number | null
          provider_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          last_transaction_at?: string | null
          min_balance_override?: number | null
          provider_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          balance?: number
          created_at?: string
          last_transaction_at?: string | null
          min_balance_override?: number | null
          provider_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_wallets_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: true
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      razorpay_orders: {
        Row: {
          amount: number
          booking_id: string | null
          created_at: string
          credit_amount: number
          id: string
          paid_at: string | null
          plan: Database["public"]["Enums"]["membership_plan"] | null
          purpose: string
          rzp_order_id: string | null
          rzp_payment_id: string | null
          service_id: string | null
          status: string
          updated_at: string
          used_booking_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id?: string | null
          created_at?: string
          credit_amount?: number
          id?: string
          paid_at?: string | null
          plan?: Database["public"]["Enums"]["membership_plan"] | null
          purpose: string
          rzp_order_id?: string | null
          rzp_payment_id?: string | null
          service_id?: string | null
          status?: string
          updated_at?: string
          used_booking_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          booking_id?: string | null
          created_at?: string
          credit_amount?: number
          id?: string
          paid_at?: string | null
          plan?: Database["public"]["Enums"]["membership_plan"] | null
          purpose?: string
          rzp_order_id?: string | null
          rzp_payment_id?: string | null
          service_id?: string | null
          status?: string
          updated_at?: string
          used_booking_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "razorpay_orders_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      service_categories: {
        Row: {
          created_at: string
          description: string
          display_order: number
          icon: string
          id: string
          is_active: boolean
          is_featured: boolean
          note: string | null
          slug: string
          theme: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          display_order?: number
          icon?: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          note?: string | null
          slug: string
          theme?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          display_order?: number
          icon?: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          note?: string | null
          slug?: string
          theme?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      service_category_charges: {
        Row: {
          booking_charge: number
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          service_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_charge?: number
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          service_id: string
          updated_at?: string
        }
        Update: {
          booking_charge?: number
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          service_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_category_charges_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: true
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      service_cities: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          state: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          state?: string
          updated_at?: string
        }
        Relationships: []
      }
      service_providers: {
        Row: {
          accepting_jobs: boolean
          address: string | null
          application_date: string
          approved_by: string | null
          approved_date: string | null
          average_rating: number | null
          badges: Json | null
          business_name: string
          city: string | null
          contact_email: string
          contact_phone: string
          coordinates: Json | null
          created_at: string
          description: string | null
          documents: Json | null
          experience_years: number | null
          id: string
          latitude: number | null
          longitude: number | null
          postal_code: string | null
          profile_photo_url: string | null
          response_time_avg: number | null
          service_areas_json: Json | null
          service_radius: number | null
          services_completed: number | null
          specializations: Json | null
          state: string | null
          status: string
          terms_accepted_at: string | null
          total_reviews: number | null
          updated_at: string
          user_id: string
          verification_notes: string | null
        }
        ComputedFields: never
        Insert: {
          accepting_jobs?: boolean
          address?: string | null
          application_date?: string
          approved_by?: string | null
          approved_date?: string | null
          average_rating?: number | null
          badges?: Json | null
          business_name: string
          city?: string | null
          contact_email: string
          contact_phone: string
          coordinates?: Json | null
          created_at?: string
          description?: string | null
          documents?: Json | null
          experience_years?: number | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          postal_code?: string | null
          profile_photo_url?: string | null
          response_time_avg?: number | null
          service_areas_json?: Json | null
          service_radius?: number | null
          services_completed?: number | null
          specializations?: Json | null
          state?: string | null
          status?: string
          terms_accepted_at?: string | null
          total_reviews?: number | null
          updated_at?: string
          user_id: string
          verification_notes?: string | null
        }
        Update: {
          accepting_jobs?: boolean
          address?: string | null
          application_date?: string
          approved_by?: string | null
          approved_date?: string | null
          average_rating?: number | null
          badges?: Json | null
          business_name?: string
          city?: string | null
          contact_email?: string
          contact_phone?: string
          coordinates?: Json | null
          created_at?: string
          description?: string | null
          documents?: Json | null
          experience_years?: number | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          postal_code?: string | null
          profile_photo_url?: string | null
          response_time_avg?: number | null
          service_areas_json?: Json | null
          service_radius?: number | null
          services_completed?: number | null
          specializations?: Json | null
          state?: string | null
          status?: string
          terms_accepted_at?: string | null
          total_reviews?: number | null
          updated_at?: string
          user_id?: string
          verification_notes?: string | null
        }
        Relationships: []
      }
      services: {
        Row: {
          category_id: string | null
          created_at: string
          description: string
          display_order: number
          icon: string
          id: string
          is_active: boolean
          is_popular: boolean | null
          name: string
          price_range: string
          tagline: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          description: string
          display_order?: number
          icon: string
          id?: string
          is_active?: boolean
          is_popular?: boolean | null
          name: string
          price_range: string
          tagline?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string
          display_order?: number
          icon?: string
          id?: string
          is_active?: boolean
          is_popular?: boolean | null
          name?: string
          price_range?: string
          tagline?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_assignments: {
        Row: {
          category_id: string | null
          city_id: string | null
          created_at: string
          id: string
          state: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          city_id?: string | null
          created_at?: string
          id?: string
          state?: string | null
          user_id: string
        }
        Update: {
          category_id?: string | null
          city_id?: string | null
          created_at?: string
          id?: string
          state?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_assignments_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_assignments_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "service_cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["user_id"]
          },
        ]
      }
      staff_members: {
        Row: {
          added_by: string | null
          created_at: string
          is_active: boolean
          notes: string | null
          staff_role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          is_active?: boolean
          notes?: string | null
          staff_role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          is_active?: boolean
          notes?: string | null
          staff_role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sub_services: {
        Row: {
          created_at: string
          description: string
          estimated_time: string
          id: string
          is_active: boolean
          is_emergency: boolean | null
          is_popular: boolean | null
          name: string
          price_range: string
          service_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          estimated_time: string
          id?: string
          is_active?: boolean
          is_emergency?: boolean | null
          is_popular?: boolean | null
          name: string
          price_range: string
          service_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          estimated_time?: string
          id?: string
          is_active?: boolean
          is_emergency?: boolean | null
          is_popular?: boolean | null
          name?: string
          price_range?: string
          service_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sub_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      user_addresses: {
        Row: {
          address_text: string
          city: string | null
          created_at: string
          id: string
          is_default: boolean
          label: string | null
          latitude: number | null
          longitude: number | null
          postal_code: string | null
          state: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_text: string
          city?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string | null
          latitude?: number | null
          longitude?: number | null
          postal_code?: string | null
          state?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address_text?: string
          city?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string | null
          latitude?: number | null
          longitude?: number | null
          postal_code?: string | null
          state?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_memberships: {
        Row: {
          amount_paid: number
          auto_renew: boolean
          cancelled_at: string | null
          created_at: string
          expires_at: string
          id: string
          payment_method: string | null
          plan: Database["public"]["Enums"]["membership_plan"]
          started_at: string
          status: Database["public"]["Enums"]["membership_status"]
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paid: number
          auto_renew?: boolean
          cancelled_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          payment_method?: string | null
          plan: Database["public"]["Enums"]["membership_plan"]
          started_at?: string
          status?: Database["public"]["Enums"]["membership_status"]
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_paid?: number
          auto_renew?: boolean
          cancelled_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          payment_method?: string | null
          plan?: Database["public"]["Enums"]["membership_plan"]
          started_at?: string
          status?: Database["public"]["Enums"]["membership_status"]
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wallet_ledger: {
        Row: {
          amount: number
          balance_after: number
          balance_before: number
          booking_id: string | null
          created_at: string
          created_by: string | null
          entry_type: string
          id: string
          notes: string | null
          provider_id: string
          reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          balance_before: number
          booking_id?: string | null
          created_at?: string
          created_by?: string | null
          entry_type: string
          id?: string
          notes?: string | null
          provider_id: string
          reference?: string | null
        }
        Update: {
          amount?: number
          balance_after?: number
          balance_before?: number
          booking_id?: string | null
          created_at?: string
          created_by?: string | null
          entry_type?: string
          id?: string
          notes?: string | null
          provider_id?: string
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wallet_ledger_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallet_ledger_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_payout_requests: {
        Row: {
          account_number: string | null
          admin_notes: string | null
          amount: number
          bank_name: string | null
          created_at: string
          id: string
          ifsc: string | null
          ledger_entry_id: string | null
          payee_name: string
          payout_method: string
          provider_id: string
          reference: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          upi_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_number?: string | null
          admin_notes?: string | null
          amount: number
          bank_name?: string | null
          created_at?: string
          id?: string
          ifsc?: string | null
          ledger_entry_id?: string | null
          payee_name: string
          payout_method: string
          provider_id: string
          reference?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          upi_id?: string | null
        }
        Update: {
          account_number?: string | null
          admin_notes?: string | null
          amount?: number
          bank_name?: string | null
          created_at?: string
          id?: string
          ifsc?: string | null
          ledger_entry_id?: string | null
          payee_name?: string
          payout_method?: string
          provider_id?: string
          reference?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          upi_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wallet_payout_requests_ledger_entry_id_fkey"
            columns: ["ledger_entry_id"]
            isOneToOne: false
            referencedRelation: "wallet_ledger"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallet_payout_requests_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_recharge_requests: {
        Row: {
          admin_notes: string | null
          amount: number
          created_at: string
          id: string
          ledger_entry_id: string | null
          provider_id: string
          reference: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          amount: number
          created_at?: string
          id?: string
          ledger_entry_id?: string | null
          provider_id: string
          reference: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          amount?: number
          created_at?: string
          id?: string
          ledger_entry_id?: string | null
          provider_id?: string
          reference?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_recharge_requests_ledger_entry_id_fkey"
            columns: ["ledger_entry_id"]
            isOneToOne: false
            referencedRelation: "wallet_ledger"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallet_recharge_requests_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_settings: {
        Row: {
          created_at: string
          default_commission: number
          demo_payments_enabled: boolean
          id: boolean
          min_balance: number
          recharge_payee_name: string | null
          recharge_upi_id: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_commission?: number
          demo_payments_enabled?: boolean
          id?: boolean
          min_balance?: number
          recharge_payee_name?: string | null
          recharge_upi_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          default_commission?: number
          demo_payments_enabled?: boolean
          id?: boolean
          min_balance?: number
          recharge_payee_name?: string | null
          recharge_upi_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      available_sub_services: {
        Row: {
          created_at: string | null
          description: string | null
          estimated_time: string | null
          id: string | null
          is_active: boolean | null
          is_emergency: boolean | null
          is_popular: boolean | null
          name: string | null
          price_range: string | null
          service_id: string | null
          service_is_active: boolean | null
          service_name: string | null
          service_title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "sub_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_adjust_customer_credit: {
        Args: {
          p_amount: number
          p_entry_type: string
          p_notes: string
          p_user_id: string
        }
        Returns: number
      }
      admin_adjust_wallet: {
        Args: {
          p_amount: number
          p_entry_type: string
          p_notes: string
          p_provider_id: string
          p_reference: string
        }
        Returns: number
      }
      admin_assign_provider: {
        Args: { p_booking_id: string; p_provider_id: string }
        Returns: boolean
      }
      admin_cancel_booking: {
        Args: { p_booking_id: string; p_reason: string; p_to_credit: boolean }
        Returns: boolean
      }
      admin_find_customers: {
        Args: { p_search: string }
        Returns: {
          credit_balance: number
          customer_id: string
          email: string
          full_name: string
          phone: string
        }[]
      }
      admin_provider_assignment_options: {
        Args: { p_booking_id: string }
        Returns: {
          block_reason: string
          business_name: string
          provider_id: string
        }[]
      }
      admin_review_payout: {
        Args: {
          p_notes?: string
          p_paid: boolean
          p_reference?: string
          p_request_id: string
        }
        Returns: boolean
      }
      admin_review_payout_account: {
        Args: { p_notes?: string; p_provider_id: string; p_verified: boolean }
        Returns: boolean
      }
      admin_review_provider: {
        Args: { p_notes?: string; p_provider_id: string; p_status: string }
        Returns: boolean
      }
      admin_review_provider_document: {
        Args: { p_document_id: string; p_notes?: string; p_verified: boolean }
        Returns: boolean
      }
      admin_review_recharge: {
        Args: { p_approve: boolean; p_notes: string; p_request_id: string }
        Returns: boolean
      }
      admin_review_refund: {
        Args: {
          p_approve: boolean
          p_notes?: string
          p_reference?: string
          p_refund_id: string
        }
        Returns: boolean
      }
      admin_review_reschedule: {
        Args: { p_approve: boolean; p_notes?: string; p_request_id: string }
        Returns: boolean
      }
      admin_set_booking_advance: {
        Args: { p_amount: number; p_booking_id: string }
        Returns: boolean
      }
      admin_set_booking_amount: {
        Args: { p_amount: number; p_booking_id: string }
        Returns: boolean
      }
      admin_set_booking_commission: {
        Args: { p_amount: number; p_booking_id: string; p_waive: boolean }
        Returns: string
      }
      admin_set_wallet_rules: {
        Args: {
          p_frozen?: boolean
          p_min_balance_override?: number
          p_provider_id: string
        }
        Returns: boolean
      }
      booking_open_refund: {
        Args: {
          p_booking_id: string
          p_by: string
          p_late: boolean
          p_reason: string
          p_to_credit: boolean
          p_user_id: string
        }
        Returns: string
      }
      booking_slot_times: { Args: { p_time: string }; Returns: string[] }
      booking_start_at: {
        Args: { p_date: string; p_time: string }
        Returns: string
      }
      confirm_payment_and_complete_booking: {
        Args: { booking_id: string; provider_user_id: string }
        Returns: boolean
      }
      current_staff_role: { Args: Record<PropertyKey, never>; Returns: string }
      customer_cancel_booking: {
        Args: { p_booking_id: string; p_reason: string; p_to_credit: boolean }
        Returns: Json
      }
      customer_pay_booking: {
        Args: { p_booking_id: string; p_kind: string; p_use_credit: boolean }
        Returns: Json
      }
      customer_quote_booking_payment: {
        Args: { p_booking_id: string; p_kind: string; p_use_credit: boolean }
        Returns: Json
      }
      customer_request_reschedule: {
        Args: {
          p_booking_id: string
          p_date: string
          p_note: string
          p_time: string
        }
        Returns: string
      }
      customer_wallet_post_entry: {
        Args: {
          p_amount: number
          p_booking_id: string
          p_created_by: string
          p_entry_type: string
          p_notes: string
          p_reference: string
          p_user_id: string
        }
        Returns: string
      }
      generate_bill_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_admin_analytics: { Args: Record<PropertyKey, never>; Returns: Json }
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_demo_payment_enabled: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_user_pro_member: { Args: { _user_id: string }; Returns: boolean }
      provider_assignment_reason: {
        Args: { p_booking_id: string; p_provider_id: string }
        Returns: string
      }
      provider_cancel_payout: {
        Args: { p_request_id: string }
        Returns: boolean
      }
      provider_decline_booking: {
        Args: { p_booking_id: string; p_reason: string }
        Returns: boolean
      }
      provider_request_payout: {
        Args: { p_amount: number; p_method: string }
        Returns: string
      }
      razorpay_fulfil_order: {
        Args: { p_order_id: string; p_payment_id: string }
        Returns: Json
      }
      resubmit_provider_application: {
        Args: { p_provider_id: string }
        Returns: boolean
      }
      save_provider_payout_account: {
        Args: {
          p_account_holder_name: string
          p_account_number: string
          p_bank_name: string
          p_ifsc: string
          p_upi_id: string
        }
        Returns: boolean
      }
      save_provider_schedule: {
        Args: { p_accepting: boolean; p_provider_id: string; p_schedule: Json }
        Returns: boolean
      }
      save_provider_services: {
        Args: { p_provider_id: string; p_service_ids: string[] }
        Returns: boolean
      }
      set_large_amount_limit: { Args: { p_amount: number }; Returns: boolean }
      staff_area_match: {
        Args: {
          p_category_ids: string[]
          p_city: string
          p_city_id: string
          p_state: string
        }
        Returns: boolean
      }
      staff_can: { Args: { p_cap: string }; Returns: boolean }
      staff_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          assignments: Json
          created_at: string
          email: string
          full_name: string
          is_active: boolean
          notes: string
          phone: string
          staff_role: string
          user_id: string
        }[]
      }
      staff_finance_ok: { Args: { p_amount: number }; Returns: boolean }
      staff_find_users: {
        Args: { p_search: string }
        Returns: {
          email: string
          full_name: string
          phone: string
          staff_role: string
          user_id: string
        }[]
      }
      staff_may_booking: {
        Args: { p_booking_id: string; p_cap: string }
        Returns: boolean
      }
      staff_recommend_provider: {
        Args: {
          p_note?: string
          p_provider_id: string
          p_recommendation: string
        }
        Returns: string
      }
      staff_remove_member: { Args: { p_user_id: string }; Returns: boolean }
      staff_save_member: {
        Args: {
          p_active: boolean
          p_assignments: Json
          p_notes: string
          p_role: string
          p_user_id: string
        }
        Returns: boolean
      }
      staff_sees_booking: {
        Args: {
          p_city: string
          p_city_id: string
          p_service_id: string
          p_state: string
        }
        Returns: boolean
      }
      staff_sees_provider: {
        Args: { p_city: string; p_provider_id: string; p_state: string }
        Returns: boolean
      }
      submit_provider_application: {
        Args: { p_profile: Json; p_services: string[]; p_terms: boolean }
        Returns: string
      }
      wallet_accept_block_reason: {
        Args: { p_provider_id: string }
        Returns: string
      }
      wallet_post_entry: {
        Args: {
          p_amount: number
          p_booking_id: string
          p_created_by: string
          p_entry_type: string
          p_notes: string
          p_provider_id: string
          p_reference: string
        }
        Returns: string
      }
      write_activity: {
        Args: {
          p_action: string
          p_amount: number
          p_details: Json
          p_entity_id: string
          p_label: string
          p_section: string
          p_table: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "customer" | "provider" | "admin"
      membership_plan: "monthly" | "annual"
      membership_status: "active" | "expired" | "cancelled"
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
      app_role: ["customer", "provider", "admin"],
      membership_plan: ["monthly", "annual"],
      membership_status: ["active", "expired", "cancelled"],
    },
  },
} as const
