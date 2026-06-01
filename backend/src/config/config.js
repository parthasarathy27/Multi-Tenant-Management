import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../.env') });

export const PORT = process.env.PORT;
export const JWT_SECRET = process.env.JWT_SECRET;

// Super Admin Static Credentials
export const SUPER_ADMIN_USERNAME = process.env.SUPER_ADMIN_USERNAME;
export const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD;
