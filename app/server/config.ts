import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, '..');

function loadLocalEnv() {
  const candidates = ['.env.local', '.env'];

  for (const fileName of candidates) {
    const fullPath = path.join(appRoot, fileName);
    if (!fs.existsSync(fullPath)) continue;

    dotenv.config({
      path: fullPath,
      override: false,
      quiet: true,
    });
    break;
  }
}

loadLocalEnv();

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is missing. Provide it via shell env or app/.env.local.`);
  }
  return value;
}

export const serverConfig = {
  port: Number(process.env.PORT || 3001),
  deepseekApiKey: required('DEEPSEEK_API_KEY'),
  deepseekBaseUrl: required('DEEPSEEK_BASE_URL'),
  deepseekModel: required('DEEPSEEK_MODEL_PROD'),
} as const;
