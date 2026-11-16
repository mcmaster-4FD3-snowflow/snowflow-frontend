// `src/lib/api.ts` and `src/lib/supabase.ts` throw at import time without these, and Jest does not load `.env.local`.
process.env.EXPO_PUBLIC_API_URL = 'https://api.test/';
process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://supabase.test';
process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'test-publishable-key';
