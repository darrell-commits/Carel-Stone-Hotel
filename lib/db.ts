import mysql, { type Pool } from "mysql2/promise";

declare global {
  var carelPool: Pool | undefined;
}

function createPool(): Pool {
  const required = ["DB_HOST", "DB_USER", "DB_NAME"] as const;
  for (const key of required) {
    if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
  }

  return mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: "utf8mb4",
    decimalNumbers: true,
    dateStrings: true,
    connectTimeout: 10000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
  });
}

function getPool(): Pool {
  if (!globalThis.carelPool) globalThis.carelPool = createPool();
  return globalThis.carelPool;
}

export const pool: Pool = new Proxy({} as Pool, {
  get(_target, property) {
    const activePool = getPool();
    const value = Reflect.get(activePool, property, activePool) as unknown;
    return typeof value === "function" ? value.bind(activePool) : value;
  },
});