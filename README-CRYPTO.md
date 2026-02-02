# 加密货币监控仪表盘

基于 UllrAI SaaS Starter Kit 构建的加密货币监控系统，集成币安 OpenAPI 实现实时价格监控、涨跌幅榜单和资金费率异动监控功能。

## 功能特性

### 核心监控仪表盘

1. **涨跌幅榜单 (Top Movers List)**
   - 多维度筛选：时间周期（1h/4h/12h/24h/7d）、市值范围、交易量阈值
   - 实时排序：按涨跌幅、市值、交易量等多种指标排序
   - 订单簿深度：可视化展示前20档买卖盘深度

2. **资金费率异动榜 (Funding Rate Anomaly List)**
   - 正费率最高榜：识别极度看涨，高杠杆多头堆积的币种
   - 负费率最高榜：识别极度看跌，高杠杆空头堆积的币种
   - 实时监控永续合约市场的资金费率异动

3. **警报系统**
   - 自定义警报规则：根据涨跌幅、交易量、资金费率等条件设置阈值
   - 自动通知：币种进入榜单前N名或达到特定阈值时自动发送通知
   - 通知中心：集中管理所有警报通知

## 技术栈

- **前端**: Next.js 16 App Router, React Server Components, shadcn/ui, Tailwind CSS
- **后端**: Next.js API Routes, Server Actions
- **数据库**: PostgreSQL + Drizzle ORM
- **数据源**: Binance REST API
- **定时任务**: Next.js API Routes (可配置为 Vercel Cron Jobs)

## 项目结构

```
src/
├── app/
│   ├── dashboard/crypto/          # 加密货币监控仪表盘页面
│   │   ├── page.tsx
│   │   └── _components/           # 仪表盘组件
│   ├── alerts/                    # 警报管理页面
│   │   ├── page.tsx               # 警报规则管理
│   │   └── notifications/page.tsx # 通知中心
│   └── api/
│       ├── cron/collect-data/     # 定时任务端点
│       ├── binance/                # 币安 API 代理
│       ├── dashboard/              # 仪表盘数据 API
│       └── alerts/                 # 警报 API
├── lib/
│   ├── binance/                   # 币安 API 集成
│   │   ├── client.ts              # API 客户端封装
│   │   ├── spot.ts                # 现货市场数据接口
│   │   └── futures.ts             # 合约市场数据接口
│   ├── data-collector/            # 数据采集服务
│   │   ├── collector.ts           # 主数据采集服务
│   │   ├── price-collector.ts     # 价格数据采集
│   │   ├── orderbook-collector.ts  # 订单簿深度采集
│   │   └── funding-rate-collector.ts # 资金费率采集
│   └── alerts/                    # 警报系统
│       ├── alert-engine.ts        # 警报引擎
│       ├── alert-rules.ts         # 警报规则管理
│       └── notifications.ts       # 通知管理
└── database/
    └── schema.ts                  # 数据库 Schema
```

## 环境变量配置

在 `.env` 文件中添加以下配置：

```env
# Binance API
BINANCE_API_BASE_URL=https://api.binance.com
BINANCE_FUTURES_API_BASE_URL=https://fapi.binance.com

# Cron Jobs (可选)
CRON_SECRET=your-secret-key-here

# 数据库配置（已包含在 SaaS Starter Kit 中）
DATABASE_URL=postgresql://user:password@localhost:5432/dbname
```

## 数据库迁移

首次运行前，需要执行数据库迁移：

```bash
# 生成迁移文件
pnpm db:generate

# 推送数据库结构（开发环境）
pnpm db:push

# 或执行迁移（生产环境）
pnpm db:migrate:prod
```

## 运行项目

### 开发环境

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev
```

访问 `http://localhost:3000/dashboard/crypto` 查看加密货币监控仪表盘。

### 定时任务配置

#### 方式一：Vercel Cron Jobs

在 `vercel.json` 中配置：

```json
{
  "crons": [
    {
      "path": "/api/cron/collect-data",
      "schedule": "*/60 * * * * *"
    }
  ]
}
```

#### 方式二：独立 Node.js 服务

使用 `node-cron` 或类似工具定期调用 `/api/cron/collect-data` 端点。

#### 方式三：手动触发

```bash
curl -X POST http://localhost:3000/api/cron/collect-data \
  -H "Authorization: Bearer your-cron-secret"
```

## API 端点

### 币安数据代理

- `GET /api/binance/ticker?symbol=BTCUSDT` - 获取24小时价格数据
- `GET /api/binance/orderbook?symbol=BTCUSDT&limit=20` - 获取订单簿数据
- `GET /api/binance/funding-rate?symbol=BTCUSDT` - 获取资金费率数据

### 仪表盘数据 API

- `GET /api/dashboard/top-movers` - 获取涨跌幅榜单数据
  - 查询参数：`period`, `category`, `minVolume`, `sortBy`, `limit`
- `GET /api/dashboard/funding-rates` - 获取资金费率异动榜数据
  - 查询参数：`type` (positive/negative/all), `limit`

### 警报 API

- `GET /api/alerts/rules` - 获取所有警报规则
- `POST /api/alerts/rules` - 创建警报规则
- `PUT /api/alerts/rules/[id]` - 更新警报规则
- `DELETE /api/alerts/rules/[id]` - 删除警报规则
- `GET /api/alerts/notifications` - 获取通知列表
- `PUT /api/alerts/notifications/[id]` - 标记通知为已读

## 使用说明

### 1. 查看涨跌幅榜单

访问 `/dashboard/crypto`，在"涨跌幅榜单"标签页中：
- 选择时间周期（1h/4h/12h/24h/7d）
- 筛选市值范围（巨市值/大中市值/小市值）
- 设置最低交易量阈值
- 选择排序方式
- 点击"查看深度"查看订单簿详情

### 2. 查看资金费率异动榜

在"资金费率异动榜"标签页中：
- 查看正费率最高榜（看涨多头堆积）
- 查看负费率最高榜（看跌空头堆积）
- 了解费率偏离度，识别交易机会

### 3. 配置警报规则

访问 `/alerts`：
- 创建自定义警报规则
- 设置触发条件（涨跌幅、交易量、资金费率等）
- 启用/禁用规则
- 查看和管理所有规则

### 4. 查看通知

访问 `/alerts/notifications`：
- 查看所有警报通知
- 标记通知为已读
- 一键标记全部已读

## 注意事项

1. **API 限流**: 币安 API 有请求频率限制，系统已实现限流机制，但仍需注意避免过度请求
2. **数据量**: 全量币种数据采集会产生大量历史数据，建议定期清理旧数据或使用数据归档策略
3. **实时性**: 默认30-60秒更新频率，可根据需要调整定时任务间隔
4. **错误处理**: 网络异常、API 限流等情况已实现完善的错误处理和重试机制
5. **性能优化**: 数据库查询已添加合适的索引，前端列表使用分页和筛选优化性能

## 开发计划

- [x] 项目初始化和环境配置
- [x] 数据库 Schema 设计
- [x] 币安 API 集成
- [x] 数据采集服务
- [x] 定时任务系统
- [x] 前端仪表盘开发
- [x] 订单簿深度可视化
- [x] 警报系统
- [x] API 路由创建
- [x] 性能优化

## 许可证

本项目基于 UllrAI SaaS Starter Kit，遵循相同的许可证。
