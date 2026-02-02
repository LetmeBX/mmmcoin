"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OrderBookViewer } from "./orderbook-viewer";

interface TopMover {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  price: number;
  volume24h: number;
  priceChange1h?: number;
  priceChange4h?: number;
  priceChange12h?: number;
  priceChange24h?: number;
  priceChange7d?: number;
  marketCap?: number;
  category?: "large" | "mid" | "small" | null;
}

interface TopMoversListProps {
  filters: {
    period: "1h" | "4h" | "12h" | "24h" | "7d";
    category?: "large" | "mid" | "small";
    minVolume: string;
    sortBy: string;
  };
}

export function TopMoversList({ filters }: TopMoversListProps) {
  const [data, setData] = useState<TopMover[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        period: filters.period,
        sortBy: `priceChange${filters.period}`,
        limit: "100",
      });

      if (filters.category) {
        params.append("category", filters.category);
      }
      if (filters.minVolume) {
        params.append("minVolume", filters.minVolume);
      }

      const response = await fetch(`/api/dashboard/top-movers?${params}`);
      const result = await response.json();

      if (result.success) {
        setData(result.data);
      } else {
        setError(result.error || "Failed to fetch data");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // 每30秒自动刷新
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [filters]);

  const getPriceChange = (item: TopMover): number | undefined => {
    switch (filters.period) {
      case "1h":
        return item.priceChange1h;
      case "4h":
        return item.priceChange4h;
      case "12h":
        return item.priceChange12h;
      case "24h":
        return item.priceChange24h;
      case "7d":
        return item.priceChange7d;
      default:
        return item.priceChange24h;
    }
  };

  const formatNumber = (num: number | undefined): string => {
    if (num === undefined || num === null) return "-";
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(2)}K`;
    return `$${num.toFixed(2)}`;
  };

  const formatPrice = (price: number): string => {
    if (price >= 1) return price.toFixed(2);
    return price.toFixed(8);
  };

  if (loading && data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>涨跌幅榜单</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[...Array(10)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>涨跌幅榜单</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-destructive text-center py-8">
            {error}
            <Button onClick={fetchData} className="mt-4" variant="outline">
              重试
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>涨跌幅榜单 ({filters.period})</CardTitle>
          <Button onClick={fetchData} variant="outline" size="sm">
            刷新
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>排名</TableHead>
                <TableHead>币种</TableHead>
                <TableHead>价格</TableHead>
                <TableHead>涨跌幅</TableHead>
                <TableHead>24h交易量</TableHead>
                <TableHead>市值</TableHead>
                <TableHead>分类</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    暂无数据
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, index) => {
                  const change = getPriceChange(item);
                  const isPositive = change !== undefined && change > 0;

                  return (
                    <TableRow key={item.symbol}>
                      <TableCell className="font-medium">
                        #{index + 1}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{item.symbol}</div>
                        <div className="text-muted-foreground text-sm">
                          {item.baseAsset}/{item.quoteAsset}
                        </div>
                      </TableCell>
                      <TableCell>{formatPrice(item.price)}</TableCell>
                      <TableCell>
                        <div
                          className={`flex items-center gap-1 ${
                            isPositive ? "text-green-500" : "text-red-500"
                          }`}
                        >
                          {isPositive ? (
                            <TrendingUp className="h-4 w-4" />
                          ) : (
                            <TrendingDown className="h-4 w-4" />
                          )}
                          <span>
                            {change !== undefined
                              ? `${isPositive ? "+" : ""}${change.toFixed(2)}%`
                              : "-"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{formatNumber(item.volume24h)}</TableCell>
                      <TableCell>
                        {item.marketCap ? formatNumber(item.marketCap) : "-"}
                      </TableCell>
                      <TableCell>
                        {item.category && (
                          <Badge variant="outline">
                            {item.category === "large"
                              ? "巨市值"
                              : item.category === "mid"
                                ? "大中市值"
                                : "小市值"}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedSymbol(item.symbol)}
                        >
                          <ArrowUpRight className="mr-1 h-3 w-3" />
                          查看深度
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
      <OrderBookViewer
        symbol={selectedSymbol}
        open={selectedSymbol !== null}
        onOpenChange={(open) => !open && setSelectedSymbol(null)}
      />
    </Card>
  );
}
