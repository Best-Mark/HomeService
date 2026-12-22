import * as Joi from 'joi';

/**
 * 环境变量校验：启动即失败优于运行期莫名报错。
 * 用 NestJS 的 validate 函数形式（Joi 17 兼容），而非 validationSchema（Nest 12 要求 StandardSchema）。
 */
const schema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  PORT: Joi.number().default(3000),
  API_PREFIX: Joi.string().default('api'),
  CORS_ORIGIN: Joi.string().default('*'),

  JWT_SECRET: Joi.string().min(8).required().messages({
    'string.min': 'JWT_SECRET 至少 8 位，生产环境务必替换为高强度随机串',
    'any.required': '缺少 JWT_SECRET，请复制 .env.example 为 .env',
  }),
  JWT_EXPIRES_IN: Joi.string().default('7d'),
  DEV_SMS_CODE: Joi.string().default('123456'),
  ADMIN_DEFAULT_USERNAME: Joi.string().default('admin'),
  ADMIN_DEFAULT_PASSWORD: Joi.string().min(6).default('admin123456'),

  DB_TYPE: Joi.string().valid('sqlite', 'mysql').default('sqlite'),
  DB_SQLITE_PATH: Joi.string().default('./data/home-service.sqlite'),
  DB_HOST: Joi.string().allow('').default('127.0.0.1'),
  DB_PORT: Joi.number().default(3306),
  DB_USER: Joi.string().allow('').default('root'),
  DB_PASSWORD: Joi.string().allow('').default(''),
  DB_NAME: Joi.string().default('home_service'),
  DB_SYNCHRONIZE: Joi.boolean().default(true),
  DB_LOGGING: Joi.boolean().default(false),

  REDIS_ENABLED: Joi.boolean().default(false),
  REDIS_HOST: Joi.string().default('127.0.0.1'),
  REDIS_PORT: Joi.number().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').default(''),
  REDIS_DB: Joi.number().default(0),

  WX_APPID: Joi.string().allow('').default(''),
  WX_SECRET: Joi.string().allow('').default(''),
  WX_MCH_ID: Joi.string().allow('').default(''),
  WX_MCH_KEY: Joi.string().allow('').default(''),
  WX_PAY_NOTIFY_URL: Joi.string().allow('').default(''),
  WX_REFUND_NOTIFY_URL: Joi.string().allow('').default(''),
  TENCENT_MAP_KEY: Joi.string().allow('').default(''),
  TENCENT_SECRET_ID: Joi.string().allow('').default(''),
  TENCENT_SECRET_KEY: Joi.string().allow('').default(''),
  TENCENT_OCR_REGION: Joi.string().allow('').default('ap-guangzhou'),
  IDENTITY_PHOTO_DIR: Joi.string().allow('').default('./data/identity-photos'),
  VIRTUAL_NUMBER_PROVIDER: Joi.string().allow('').default(''),
  VIRTUAL_NUMBER_APP_ID: Joi.string().allow('').default(''),
  VIRTUAL_NUMBER_SECRET: Joi.string().allow('').default(''),
  OSS_PROVIDER: Joi.string().valid('local', 'oss', 'cos').default('local'),
  OSS_LOCAL_DIR: Joi.string().default('./uploads'),
  OSS_PUBLIC_BASE_URL: Joi.string().default('/static'),

  APP_VERSION: Joi.string().default('0.1.0'),
  UPDATE_REPO: Joi.string().allow('').default(''),
  UPDATE_BRANCH: Joi.string().default('main'),
  UPDATE_ENABLED: Joi.boolean().default(false),
  UPDATE_TOKEN: Joi.string().allow('').default(''),
  UPDATE_ROOT: Joi.string().allow('').default(''),
  SELF_HEAL_INTERVAL_MIN: Joi.number().min(1).default(30),
}).unknown(true);

export function validateEnv(config: Record<string, unknown>) {
  const { error, value } = schema.validate(config, { abortEarly: false, allowUnknown: true });
  if (error) throw new Error(`环境变量配置错误：${error.message}`);
  return value;
}
