export interface Client {
  id: number;
  name: string;
  email: string;
  phone: string;
  avatar_initials: string;
  avatar_color: string;
  online: number;
  status: 'lead' | 'plans_to_assign' | 'active' | 'inactive';
  plan_type: 'subscription' | 'one_time' | 'manual';
  flag_plans_to_update: number;
  flag_completing_soon: number;
  flag_payment_pending: number;
  flag_in_trial: number;
  current_week: number;
  current_day: number;
  total_weeks: number;
  program_label: string;
  goal: string;
  gender: string;
  age: number;
  height_cm: number;
  weight_kg: number;
  target_weight_kg: number;
  body_fat_pct: number;
  daily_calorie_target: number;
  daily_protein_target: number;
  daily_fat_target: number;
  daily_carb_target: number;
  daily_water_target_ml: number;
  assigned_workout_schedule_id: number | null;
  assigned_meal_schedule_id: number | null;
  assigned_meal_plan_id: number | null;
  assigned_supplement_plan_id: number | null;
  assigned_payment_plan_id: number | null;
  lead_source: string;
  notes: string;
  joined_at: string;
  renewal_date: string;
}

export interface Exercise {
  id: number;
  name: string;
  category: string;
  exercise_type: string;
  tracking_fields: string;
  equipment: string;
  muscle_groups: string[];
  target_area: string[];
  difficulty: string;
  icon_key: string;
  calories_per_min: number;
  instructions: string[];
  video_url: string;
}

export interface WorkoutItem {
  exercise_id?: number;
  name: string;
  sets: number;
  reps: string;
  weight: string;
  rest_sec: number;
  set_label?: string;
}

export interface Workout {
  id: number;
  title: string;
  category: string;
  duration_mins: number;
  intensity: string;
  calories_est: number;
  heart_rate_range: string;
  target_muscles: string;
  description: string;
  items: WorkoutItem[];
  home_items: WorkoutItem[];
  cover_theme: string;
  in_explore: number;
  downloads_count: number;
}

export interface CardioActivity {
  id: number;
  name: string;
  cardio_type: string;
  duration_mins: number;
  distance_km: number;
  calories_est: number;
  intensity: string;
  heart_rate_zone: string;
  description: string;
  intervals: { label: string; mins: number; speed?: string; incline?: string; pace?: string }[];
}

export interface WorkoutSchedule {
  id: number;
  title: string;
  total_weeks: number;
  days_per_week: number;
  level: string;
  goal: string;
  description: string;
  schedule: Record<string, { workout_ids?: number[]; cardio_ids?: number[]; label: string }>;
  assigned_count: number;
  in_explore: number;
}

export interface FoodItem {
  id: number;
  name: string;
  category: string;
  serving_label: string;
  serving_unit: string;
  grams_per_serving: number;
  base_unit: 'gm' | 'ml';
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  fiber_g: number;
  sugar_g: number;
  sodium_mg: number;
  icon_key: string;
  brand: string;
  is_verified: number;
  is_favorite: number;
  conversion_notes: string;
}

export interface UnitConversion {
  id: number;
  name: string;
  from_unit: string;
  to_unit: string;
  multiplier: number;
  category: string;
  notes: string;
  is_default: number;
}

export interface Recipe {
  id: number;
  title: string;
  category: string;
  prep_mins: number;
  servings: number;
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  ingredients: {
    food_item_id?: number;
    name: string;
    qty: number;
    unit: string;
    grams: number;
    calories: number;
    protein_g: number;
    fat_g: number;
    carbs_g: number;
  }[];
  instructions: string[];
  cover_theme: string;
  in_explore: number;
}

export interface MealPlan {
  id: number;
  title: string;
  tags: string[];
  description: string;
  total_calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  meals: {
    meal_name: string;
    target_cals: number;
    items: {
      food_item_id?: number;
      name: string;
      amount_label: string;
      calories: number;
      protein_g: number;
      fat_g: number;
      carbs_g: number;
      done?: boolean;
    }[];
  }[];
  cover_theme: string;
  in_explore: number;
}

export interface Supplement {
  id: number;
  name: string;
  category: string;
  dosage_label: string;
  timing: string;
  frequency: string;
  benefits: string;
  warnings: string;
  brand: string;
}

export interface SupplementPlan {
  id: number;
  title: string;
  goal: string;
  duration_weeks: number;
  description: string;
  items: { supplement_id?: number; name: string; timing: string; dosage: string; notes: string }[];
}

export interface MealSchedule {
  id: number;
  title: string;
  total_weeks: number;
  description: string;
  days: Record<string, { meal_plan_id?: number; label: string }>;
  assigned_count: number;
}

export interface ResourceItem {
  id: number;
  title: string;
  type: 'PDF' | 'Video' | 'Guide' | 'Link' | 'Checklist';
  category: string;
  description: string;
  url_or_meta: string;
  size_label: string;
  duration_label: string;
  tags: string[];
  assigned_client_ids: number[];
  in_explore: number;
  views_count: number;
}

export interface LocationItem {
  id: number;
  name: string;
  kind: string;
  address_or_link: string;
  capacity: number;
  rooms: string[];
  active: number;
}

export interface Appointment {
  id: number;
  title: string;
  kind: 'class' | 'one_on_one';
  client_id: number | null;
  client_name: string;
  coach_name: string;
  location_id: number | null;
  location_name: string;
  date: string;
  start_time: string;
  end_time: string;
  duration_mins: number;
  capacity: number;
  booked_count: number;
  attendees: string[];
  status: 'scheduled' | 'completed' | 'cancelled' | 'pending';
  color: string;
  notes: string;
}

export interface SmartFlow {
  id: number;
  title: string;
  description: string;
  trigger_event: string;
  active: number;
  enrolled_count: number;
  steps: { day: number; type: string; title: string; detail: string }[];
}

export interface PaymentPlan {
  id: number;
  title: string;
  billing_type: 'subscription' | 'one_time';
  price: number;
  currency: string;
  billing_cycle: string;
  duration_weeks: number;
  description: string;
  includes: string[];
  how_it_works: string[];
  active: number;
  subscriber_count: number;
  cover_theme: string;
  featured: number;
}

export interface Sale {
  id: number;
  client_id: number | null;
  client_name: string;
  payment_plan_id: number | null;
  plan_title: string;
  amount: number;
  currency: string;
  billing_type: string;
  status: 'paid' | 'pending' | 'refunded';
  payment_method: string;
  transaction_ref?: string;
  created_at: string;
}

export interface MessageItem {
  id: number;
  client_id: number;
  sender_role: 'coach' | 'client';
  sender_name: string;
  body: string;
  attachment_type: string;
  attachment_label: string;
  read_by_coach: number;
  read_by_client: number;
  created_at: string;
}

export interface MessageThread {
  id: number;
  name: string;
  email: string;
  avatar_initials: string;
  avatar_color: string;
  online: number;
  status: string;
  program_label: string;
  last_message: MessageItem | null;
  unread_count: number;
}

export interface Broadcast {
  id: number;
  title: string;
  segment: string;
  channel: string;
  body: string;
  recipient_count: number;
  open_rate: number;
  status: string;
  scheduled_for: string;
  created_at: string;
}

export interface CheckIn {
  id: number;
  client_id: number;
  client_name: string;
  submitted_at: string;
  status: 'pending' | 'reviewed';
  weight_kg: number;
  body_fat_pct: number;
  waist_cm: number;
  sleep_hrs: number;
  energy_score: number;
  soreness_score: number;
  adherence_pct: number;
  client_note: string;
  coach_feedback: string;
  photo_labels: string[];
  reviewed_at: string | null;
}

export interface ClientLog {
  id: number;
  client_id: number;
  log_date: string;
  log_type: 'water' | 'workout' | 'meal' | 'measurement';
  value_num: number;
  value_unit: string;
  label: string;
  payload: Record<string, any>;
  created_at: string;
}

export interface DashboardSummary {
  kpis: {
    leads: number;
    plans_to_assign: number;
    plans_to_update: number;
    completing_soon: number;
    messages: number;
    check_ins: number;
  };
  active_clients: {
    total: number;
    subscription: number;
    one_time: number;
    manual: number;
  };
  sales: {
    total_revenue: number;
    pending_revenue: number;
    mrr: number;
    transactions_count: number;
  };
  counts: Record<string, number>;
  upcoming_appointments: Appointment[];
  recent_checkins: CheckIn[];
  settings: Record<string, any>;
}

export interface ClientSnapshot {
  client: Client;
  today: string;
  workout_schedule: WorkoutSchedule | null;
  workouts: Workout[];
  exercises: Exercise[];
  meal_plan: MealPlan | null;
  supplement_plan: SupplementPlan | null;
  nutrition_today: {
    calories: number;
    protein_g: number;
    fat_g: number;
    carbs_g: number;
    logs: ClientLog[];
  };
  water: {
    today_ml: number;
    target_ml: number;
    logs: ClientLog[];
  };
  workout_logs: ClientLog[];
  measurements: ClientLog[];
  check_ins: CheckIn[];
  messages: MessageItem[];
  resources: ResourceItem[];
  payment_plans: PaymentPlan[];
  food_items: FoodItem[];
  unit_conversions: UnitConversion[];
  live_sessions?: { id: number; title: string; status: string; active_count: number; stream_room_url: string }[];
  explore_config: Record<string, any>;
  settings: Record<string, any>;
}
