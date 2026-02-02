import {
  pgTable,
  text,
  integer,
  timestamp,
  boolean,
  uuid,
  index,
  pgEnum,
  jsonb,
  doublePrecision,
  bigint,
} from "drizzle-orm/pg-core";

// 定义用户角色枚举
export const userRoleEnum = pgEnum("user_role", [
  "user",
  "admin",
  "super_admin",
]);

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("emailVerified").notNull(),
  image: text("image"),
  role: userRoleEnum("role").notNull().default("user"),
  paymentProviderCustomerId: text("paymentProviderCustomerId").unique(),
  createdAt: timestamp("createdAt").notNull(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expiresAt").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("createdAt").notNull(),
  updatedAt: timestamp("updatedAt").notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  // Pre-parsed userAgent fields for performance optimization
  os: text("os"),
  browser: text("browser"),
  deviceType: text("deviceType"),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
});

export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("accountId").notNull(),
    providerId: text("providerId").notNull(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("accessToken"),
    refreshToken: text("refreshToken"),
    idToken: text("idToken"),
    accessTokenExpiresAt: timestamp("accessTokenExpiresAt"),
    refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("createdAt").notNull(),
    updatedAt: timestamp("updatedAt").notNull(),
  },
  (table) => {
    return {
      userIdx: index("accounts_userId_idx").on(table.userId),
    };
  },
);

export const verifications = pgTable("verifications", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt"),
  updatedAt: timestamp("updatedAt"),
});

// Subscription table to store user subscription information
export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    customerId: text("customerId").notNull(),
    subscriptionId: text("subscriptionId").notNull().unique(),
    productId: text("productId").notNull(),
    status: text("status").notNull(),
    currentPeriodStart: timestamp("currentPeriodStart"),
    currentPeriodEnd: timestamp("currentPeriodEnd"),
    canceledAt: timestamp("canceledAt"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => {
    return {
      userIdx: index("subscriptions_userId_idx").on(table.userId),
      customerIdIdx: index("subscriptions_customerId_idx").on(table.customerId),
    };
  },
);

// Payment records table to store payment history
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    customerId: text("customerId").notNull(),
    subscriptionId: text("subscriptionId"),
    productId: text("productId").notNull(),
    paymentId: text("paymentId").notNull().unique(),
    amount: integer("amount").notNull(),
    currency: text("currency").notNull().default("usd"),
    status: text("status").notNull(),
    paymentType: text("paymentType").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => {
    return {
      userIdx: index("payments_userId_idx").on(table.userId),
    };
  },
);

// Webhook events table to ensure idempotency
export const webhookEvents = pgTable(
  "webhook_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: text("eventId").notNull().unique(), // Unique identifier from webhook provider
    eventType: text("eventType").notNull(),
    provider: text("provider").notNull().default("creem"), // Support multiple providers
    processed: boolean("processed").notNull().default(true),
    processedAt: timestamp("processedAt").notNull().defaultNow(),
    payload: text("payload"), // Store original payload for debugging
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => {
    return {
      eventIdIdx: index("webhook_events_eventId_idx").on(table.eventId),
      providerIdx: index("webhook_events_provider_idx").on(table.provider),
    };
  },
);

// File uploads table to store uploaded file metadata
export const uploads = pgTable(
  "uploads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fileKey: text("fileKey").notNull(), // Key in R2 storage
    url: text("url").notNull(), // Public access URL
    fileName: text("fileName").notNull(), // Original file name
    fileSize: integer("fileSize").notNull(), // File size in bytes
    contentType: text("contentType").notNull(), // MIME type
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => {
    return {
      userIdx: index("uploads_userId_idx").on(table.userId),
      fileKeyIdx: index("uploads_fileKey_idx").on(table.fileKey),
    };
  },
);

// 定义市值分类枚举
export const marketCapCategoryEnum = pgEnum("market_cap_category", [
  "large", // 巨市值
  "mid", // 大中市值
  "small", // 小市值（土狗币）
]);

// Symbols table - 币种基础信息表
export const symbols = pgTable(
  "symbols",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    symbol: text("symbol").notNull().unique(), // 交易对符号，如 BTCUSDT
    baseAsset: text("baseAsset").notNull(), // 基础资产，如 BTC
    quoteAsset: text("quoteAsset").notNull(), // 计价资产，如 USDT
    status: text("status").notNull().default("TRADING"), // 交易状态
    marketCap: doublePrecision("marketCap"), // 市值（USD）
    category: marketCapCategoryEnum("category"), // 市值分类
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => {
    return {
      symbolIdx: index("symbols_symbol_idx").on(table.symbol),
      categoryIdx: index("symbols_category_idx").on(table.category),
    };
  },
);

// Price snapshots table - 价格快照表（历史数据）
export const priceSnapshots = pgTable(
  "price_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    symbolId: uuid("symbolId")
      .notNull()
      .references(() => symbols.id, { onDelete: "cascade" }),
    price: doublePrecision("price").notNull(), // 当前价格
    volume24h: doublePrecision("volume24h").notNull(), // 24小时交易量
    priceChange1h: doublePrecision("priceChange1h"), // 1小时涨跌幅（百分比）
    priceChange4h: doublePrecision("priceChange4h"), // 4小时涨跌幅
    priceChange12h: doublePrecision("priceChange12h"), // 12小时涨跌幅
    priceChange24h: doublePrecision("priceChange24h"), // 24小时涨跌幅
    priceChange7d: doublePrecision("priceChange7d"), // 7天涨跌幅
    timestamp: timestamp("timestamp").notNull().defaultNow(),
  },
  (table) => {
    return {
      symbolIdIdx: index("price_snapshots_symbolId_idx").on(table.symbolId),
      timestampIdx: index("price_snapshots_timestamp_idx").on(table.timestamp),
      symbolTimestampIdx: index("price_snapshots_symbol_timestamp_idx").on(
        table.symbolId,
        table.timestamp,
      ),
    };
  },
);

// Orderbook snapshots table - 订单簿深度快照
export const orderbookSnapshots = pgTable(
  "orderbook_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    symbolId: uuid("symbolId")
      .notNull()
      .references(() => symbols.id, { onDelete: "cascade" }),
    bids: jsonb("bids").notNull(), // 买单深度数组 [[price, quantity], ...]
    asks: jsonb("asks").notNull(), // 卖单深度数组 [[price, quantity], ...]
    timestamp: timestamp("timestamp").notNull().defaultNow(),
  },
  (table) => {
    return {
      symbolIdIdx: index("orderbook_snapshots_symbolId_idx").on(table.symbolId),
      timestampIdx: index("orderbook_snapshots_timestamp_idx").on(
        table.timestamp,
      ),
    };
  },
);

// Funding rates table - 资金费率历史数据
export const fundingRates = pgTable(
  "funding_rates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    symbolId: uuid("symbolId")
      .notNull()
      .references(() => symbols.id, { onDelete: "cascade" }),
    fundingRate: doublePrecision("fundingRate").notNull(), // 资金费率
    markPrice: doublePrecision("markPrice").notNull(), // 标记价格
    nextFundingTime: timestamp("nextFundingTime"), // 下次资金费率时间
    timestamp: timestamp("timestamp").notNull().defaultNow(),
  },
  (table) => {
    return {
      symbolIdIdx: index("funding_rates_symbolId_idx").on(table.symbolId),
      timestampIdx: index("funding_rates_timestamp_idx").on(table.timestamp),
      symbolTimestampIdx: index("funding_rates_symbol_timestamp_idx").on(
        table.symbolId,
        table.timestamp,
      ),
    };
  },
);

// Alert rules table - 警报规则表
export const alertRules = pgTable(
  "alert_rules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(), // 规则名称
    conditions: jsonb("conditions").notNull(), // 条件配置 JSON
    enabled: boolean("enabled").notNull().default(true), // 是否启用
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => {
    return {
      enabledIdx: index("alert_rules_enabled_idx").on(table.enabled),
    };
  },
);

// Notifications table - 站内通知表
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    alertRuleId: uuid("alertRuleId").references(() => alertRules.id, {
      onDelete: "set null",
    }), // 关联的警报规则
    symbolId: uuid("symbolId").references(() => symbols.id, {
      onDelete: "set null",
    }), // 关联的币种
    message: text("message").notNull(), // 通知消息
    data: jsonb("data"), // 附加数据 JSON
    read: boolean("read").notNull().default(false), // 是否已读
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => {
    return {
      readIdx: index("notifications_read_idx").on(table.read),
      createdAtIdx: index("notifications_createdAt_idx").on(table.createdAt),
      alertRuleIdIdx: index("notifications_alertRuleId_idx").on(
        table.alertRuleId,
      ),
    };
  },
);
