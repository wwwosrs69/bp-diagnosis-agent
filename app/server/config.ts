export const serverConfig = {
  port: Number(process.env.PORT || 3001),
  deepseekApiKey: process.env.DEEPSEEK_API_KEY,
  deepseekBaseUrl: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
  deepseekModelProd: process.env.DEEPSEEK_MODEL_PROD || 'deepseek-v4-flash',
} as const;
