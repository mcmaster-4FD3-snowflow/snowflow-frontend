import type { Session } from '@supabase/supabase-js';

import type { ActiveRoute, ActiveRouteStop } from '@/features/routes/types';
import type { Customer, Driver, Job, JobWithLocation, Location, Profile, UserRole } from '@/types/database';

export function makeStop(overrides: Partial<ActiveRouteStop> = {}): ActiveRouteStop {
  const sequence = overrides.sequence_order ?? 1;
  return {
    stop_id: `stop-${sequence}`,
    job_id: `job-${sequence}`,
    sequence_order: sequence,
    status: 'PENDING',
    name: `Customer ${sequence}`,
    address: `${sequence} Main St`,
    latitude: 43.25 + sequence / 100,
    longitude: -79.87,
    priority: 1,
    photo_url: null,
    completed_at: null,
    ...overrides,
  };
}

export function makeRoute(overrides: Partial<ActiveRoute> = {}): ActiveRoute {
  return {
    route_id: 'route-1',
    total_duration_sec: 3600,
    depot_latitude: 43.2,
    depot_longitude: -79.9,
    overview_polyline: '',
    stops: [makeStop()],
    ...overrides,
  };
}

export function makeProfile(role: UserRole = 'driver', overrides: Partial<Profile> = {}): Profile {
  return {
    id: 'user-1',
    email: 'driver@example.com',
    first_name: 'Dana',
    last_name: 'Driver',
    role,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

export function makeSession(userId = 'user-1'): Session {
  return {
    access_token: `token-${userId}`,
    refresh_token: 'refresh',
    expires_in: 3600,
    token_type: 'bearer',
    user: { id: userId, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01' },
  } as Session;
}

export function makeLocation(overrides: Partial<Location> = {}): Location {
  return {
    id: 'location-1',
    customer_id: 'customer-1',
    manager_id: null,
    name: 'Plaza Lot',
    address: '1 Plaza Rd',
    latitude: 43.25,
    longitude: -79.87,
    priority: 1,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

export function makeJob(overrides: Partial<JobWithLocation> = {}): JobWithLocation {
  const job: Job = {
    id: 'job-1',
    location_id: 'location-1',
    status: 'PENDING',
    triggered_by: 'MANUAL',
    trigger_depth_cm: null,
    created_at: '2026-01-01T00:00:00Z',
  };
  return { ...job, location: makeLocation(), ...overrides };
}

export function makeCustomer(overrides: Partial<Customer> = {}): Customer {
  return {
    id: 'customer-1',
    manager_id: null,
    company_name: 'Acme Corp',
    contact_name: 'Ada',
    email: 'ada@example.com',
    phone: '555-0100',
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

export function makeDriver(overrides: Partial<Driver> = {}): Driver {
  return {
    id: 'driver-1',
    first_name: 'Sam',
    last_name: 'Plow',
    phone_number: '555-0101',
    truck_identifier: 'TRUCK-1',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}
