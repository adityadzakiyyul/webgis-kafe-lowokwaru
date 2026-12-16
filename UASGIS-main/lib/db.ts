import postgres from 'postgres';

let client: ReturnType<typeof postgres> | null = null;

function getClient() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL belum dikonfigurasi');
  }
  if (!client) {
    client = postgres(process.env.DATABASE_URL, {
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
    });
  }
  return client;
}

export const sql = new Proxy((() => {}) as unknown as ReturnType<typeof postgres>, {
  apply(_target, _thisArg, args) {
    return (getClient() as unknown as (...a: unknown[]) => unknown)(...args);
  },
  get(_target, prop) {
    const instance = getClient();
    const val = (instance as unknown as Record<PropertyKey, unknown>)[prop];
    return typeof val === 'function' ? val.bind(instance) : val;
  },
});