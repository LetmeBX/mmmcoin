import env from "@/env";

/**
 * 币安 API 客户端基础封装
 * 提供统一的 HTTP 请求方法、错误处理和限流管理
 */

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  params?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
  baseUrl?: string;
}

interface RateLimitInfo {
  limit: number;
  remaining: number;
  resetTime: number;
}

class BinanceClient {
  private baseUrl: string;
  private futuresBaseUrl: string;
  private apiKey?: string;
  private apiSecret?: string;
  private rateLimitMap: Map<string, RateLimitInfo> = new Map();
  private requestQueue: Array<() => Promise<any>> = [];
  private isProcessingQueue = false;

  constructor() {
    this.baseUrl = env.BINANCE_API_BASE_URL;
    this.futuresBaseUrl = env.BINANCE_FUTURES_API_BASE_URL;
    this.apiKey = env.BINANCE_API_KEY;
    this.apiSecret = env.BINANCE_API_SECRET;
  }

  /**
   * 通用请求方法
   */
  private async request<T>(
    endpoint: string,
    options: RequestOptions = {},
  ): Promise<T> {
    const {
      method = "GET",
      params = {},
      headers = {},
      baseUrl,
    } = options;

    const url = new URL(
      endpoint,
      baseUrl || this.baseUrl,
    );

    // 添加查询参数
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value));
      }
    });

    // 检查限流
    await this.checkRateLimit(endpoint);

    // 如果提供了 API key，添加到请求头（用于提高请求频率限制）
    const requestHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      ...headers,
    };

    if (this.apiKey) {
      requestHeaders["X-MBX-APIKEY"] = this.apiKey;
    }

    try {
      const response = await fetch(url.toString(), {
        method,
        headers: requestHeaders,
      });

      // 更新限流信息
      this.updateRateLimit(endpoint, response);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new BinanceAPIError(
          errorData.msg || `HTTP ${response.status}`,
          response.status,
          errorData,
        );
      }

      return await response.json();
    } catch (error) {
      if (error instanceof BinanceAPIError) {
        throw error;
      }

      // 网络错误或其他错误，实现重试机制
      throw new BinanceAPIError(
        `Request failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        0,
        {},
      );
    }
  }

  /**
   * 检查并等待限流
   */
  private async checkRateLimit(endpoint: string): Promise<void> {
    const limitInfo = this.rateLimitMap.get(endpoint);
    if (!limitInfo) {
      return;
    }

    if (limitInfo.remaining <= 0) {
      const waitTime = Math.max(0, limitInfo.resetTime - Date.now());
      if (waitTime > 0) {
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }
  }

  /**
   * 更新限流信息
   */
  private updateRateLimit(endpoint: string, response: Response): void {
    const limitHeader = response.headers.get("X-MBX-USED-WEIGHT-1M");
    const remainingHeader = response.headers.get("X-MBX-ORDER-COUNT-1M");

    if (limitHeader && remainingHeader) {
      this.rateLimitMap.set(endpoint, {
        limit: parseInt(limitHeader, 10),
        remaining: parseInt(remainingHeader, 10),
        resetTime: Date.now() + 60000, // 1分钟后重置
      });
    }
  }

  /**
   * GET 请求
   */
  async get<T>(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined>,
    baseUrl?: string,
  ): Promise<T> {
    return this.request<T>(endpoint, {
      method: "GET",
      params,
      baseUrl,
    });
  }

  /**
   * POST 请求
   */
  async post<T>(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined>,
    baseUrl?: string,
  ): Promise<T> {
    return this.request<T>(endpoint, {
      method: "POST",
      params,
      baseUrl,
    });
  }

  /**
   * 获取现货 API 基础 URL
   */
  getSpotBaseUrl(): string {
    return this.baseUrl;
  }

  /**
   * 获取合约 API 基础 URL
   */
  getFuturesBaseUrl(): string {
    return this.futuresBaseUrl;
  }
}

/**
 * 币安 API 错误类
 */
export class BinanceAPIError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public data: any,
  ) {
    super(message);
    this.name = "BinanceAPIError";
  }
}

// 导出单例客户端
export const binanceClient = new BinanceClient();
