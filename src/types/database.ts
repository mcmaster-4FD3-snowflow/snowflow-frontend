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

export type Location = {
  id: string;
  customer_id: string;
  manager_id: string | null;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  priority: number;
  created_at: string;
};

export type Customer = {
  id: string;
  manager_id: string | null;
  company_name: string;
  contact_name: string | null;
  email: string | null;
  phone: string;
  created_at: string;
};

export type Job = {
  id: string;
  location_id: string;
  status: JobStatus;
  triggered_by: 'SNOWFALL_THRESHOLD' | 'MANUAL';
  trigger_depth_cm: number | null;
  created_at: string;
};

export type JobWithLocation = Job & { location: Location };

export type AssignedJob = JobWithLocation & { route_id: string | null; driver_id: string | null };

export type Issue = {
  id: string;
  creator_id: string;
  job_id: string;
  created_at: string;
  status: string;
  reason: string;
  additional_details: string | null;
};

export function isJobCompleted(status: JobStatus): boolean {
  return status === 'COMPLETED';
}

export type Driver = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone_number: string;
  truck_identifier: string;
  is_active: boolean;
  created_at: string;
};

export function isDriverActive(driver: Driver): boolean {
  return driver.is_active;
}
