export const SAMPLE = {
  project: 'jason',
  version: '1.0.0',
  private: false,
  homepage: 'https://example.com/jason',
  maintainers: [
    { id: 1, name: 'Ada', email: 'ada@example.com', roles: ['admin', 'dev'], joined: '2023-04-12T09:30:00Z' },
    { id: 2, name: 'Linus', email: 'linus@example.com', roles: ['dev'], joined: '2024-01-02T16:05:00Z', timezone: 'UTC+2' },
    { id: 3, name: 'Grace', roles: [], joined: '2024-08-19T11:00:00Z', avatar: null },
  ],
  config: { theme: 'brutal', indent: 2, ratio: 0.618, features: { schema: true, diff: true, tree: true } },
};

export const SAMPLE_A = {
  name: 'service',
  version: 3,
  tags: ['api', 'core'],
  owners: [
    { id: 'u1', name: 'Ada', active: true },
    { id: 'u2', name: 'Linus', active: true },
  ],
  limits: { rps: 100, burst: 200 },
};

export const SAMPLE_B = {
  version: 4,
  name: 'service',
  limits: { burst: 200, rps: '150' },
  owners: [
    { id: 'u2', active: false, name: 'Linus' },
    { id: 'u3', name: 'Grace', active: true },
  ],
  tags: ['core', 'api', 'edge'],
};
