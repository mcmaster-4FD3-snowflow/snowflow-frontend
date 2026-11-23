/**
 * Stand-in for `@/lib/api` that avoids loading the real Supabase client.
 * Usage: `jest.mock('@/lib/api', () => require('@test-utils/apiMock').createApiMock());`
 * Then import `ApiError`/`apiGet`/... from `@/lib/api` and configure them with `jest.mocked(...)`.
 */
export function createApiMock() {
  class ApiError extends Error {
    status: number;

    constructor(status: number, message: string) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
    }
  }

  return {
    ApiError,
    apiGet: jest.fn(),
    apiPost: jest.fn(),
    apiPatch: jest.fn(),
    apiPatchFormData: jest.fn(),
    apiDelete: jest.fn(),
  };
}
