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
