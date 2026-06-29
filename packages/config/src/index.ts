export const env = {
  DATABASE_URL: process.env['DATABASE_URL'] ?? '',
  REDIS_URL: process.env['REDIS_URL'] ?? '',
  NEXTAUTH_URL: process.env['NEXTAUTH_URL'] ?? 'http://localhost:3000',
  NEXTAUTH_SECRET: process.env['NEXTAUTH_SECRET'] ?? '',
  NODE_ENV: (process.env['NODE_ENV'] ?? 'development') as 'development' | 'production' | 'test',
  APP_URL: process.env['NEXT_PUBLIC_APP_URL'] ?? 'http://localhost:3000',
  APP_VERSION: process.env['NEXT_PUBLIC_APP_VERSION'] ?? '0.1.0',
  OPENAI_API_KEY: process.env['OPENAI_API_KEY'] ?? '',
  ANTHROPIC_API_KEY: process.env['ANTHROPIC_API_KEY'] ?? '',
  MINIO_ENDPOINT: process.env['MINIO_ENDPOINT'] ?? 'localhost',
  MINIO_PORT: Number(process.env['MINIO_PORT'] ?? 9000),
  MINIO_ACCESS_KEY: process.env['MINIO_ACCESS_KEY'] ?? '',
  MINIO_SECRET_KEY: process.env['MINIO_SECRET_KEY'] ?? '',
  MINIO_BUCKET: process.env['MINIO_BUCKET'] ?? 'tradingos',
} as const;

export const isDev = env.NODE_ENV === 'development';
export const isProd = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
