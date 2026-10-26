export type UserRole = 'manager' | 'driver';

export type Profile = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
};

type Insertable<T, Optional extends keyof T> = Omit<T, Optional> & Partial<Pick<T, Optional>>;

export type Database = {
  public: {
    Tables: {
      Profile: {
        Row: Profile;
        Insert: Insertable<Profile, 'first_name' | 'last_name' | 'created_at' | 'updated_at'>;
        Update: Partial<Profile>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: {
      user_role: UserRole;
    };
    CompositeTypes: Record<never, never>;
  };
};

export function fullName(profile: Profile): string | null {
  const name = [profile.first_name, profile.last_name].filter(Boolean).join(' ').trim();
  return name.length > 0 ? name : null;
}

export type JobStatus = 'PENDING' | 'DISPATCHED' | 'COMPLETED' | 'CANCELLED';

export type Job = {
  id: string;
  location_id: string;
  status: JobStatus;
  triggered_by: string;
  trigger_depth_cm: number | null;
  created_at: string;
};

export function isJobCompleted(status: JobStatus): boolean {
  return status === 'COMPLETED';
}

export type Driver = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string;
  truck_identifier: string;
  is_active: boolean;
  created_at: string;
};

export function isDriverActive(driver: Driver): boolean {
  return driver.is_active;
}
