// Creates the database (if needed) and tables. No mysql CLI required - works from a Windows terminal.
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const here = path.dirname(fileURLToPath(import.meta.url));
const { DB_HOST = 'localhost', DB_PORT = 3306, DB_USER = 'root', DB_PASSWORD = '', DB_NAME = 'arcadiagallery' } = process.env;

if (!/^[A-Za-z0-9_]+$/.test(DB_NAME)) {
  console.error('DB_NAME may only contain letters, numbers and underscores.');
  process.exit(1);
}

const conn = await mysql.createConnection({
  host: DB_HOST, port: Number(DB_PORT), user: DB_USER, password: DB_PASSWORD, multipleStatements: true,
});
await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4`);
await conn.query(`USE \`${DB_NAME}\``);
await conn.query(fs.readFileSync(path.join(here, '..', 'schema.sql'), 'utf8'));
await conn.end();
console.log(`Database "${DB_NAME}" is ready.`);
