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
import { TrendingUp, TrendingDown, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface FundingRate {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  fundingRate: number;
  markPrice: number;
  averageRate: number;
  deviation: number;
  isPositive: boolean;
  nextFundingTime?: Date;
}

export function FundingRateList() {
  const [positiveRates, setPositiveRates] = useState<FundingRate[]>([]);
  const [negativeRates, setNegativeRates] = useState<FundingRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // 获取正费率最高榜
      const positiveResponse = await fetch(
        "/api/dashboard/funding-rates?type=positive&limit=50",
      );
      const positiveResult = await positiveResponse.json();

      // 获取负费率最高榜
      const negativeResponse = await fetch(
        "/api/dashboard/funding-rates?type=negative&limit=50",
      );
      const negativeResult = await negativeResponse.json();

      if (positiveResult.success) {
        setPositiveRates(positiveResult.data);
      }
      if (negativeResult.success) {
        setNegativeRates(negativeResult.data);
      }

      if (!positiveResult.success || !negativeResult.success) {
        setError("Failed to fetch funding rate data");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // 每60秒自动刷新
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, []);

  const formatRate = (rate: number): string => {
    return `${(rate * 100).toFixed(4)}%`;
  };

  const formatPrice = (price: number): string => {
    if (price >= 1) return price.toFixed(2);
    return price.toFixed(8);
  };

  if (loading && positiveRates.length === 0 && negativeRates.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>资金费率异动榜</CardTitle>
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
          <CardTitle>资金费率异动榜</CardTitle>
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

  const renderTable = (rates: FundingRate[], title: string) => (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>排名</TableHead>
            <TableHead>币种</TableHead>
            <TableHead>当前费率</TableHead>
            <TableHead>平均费率</TableHead>
            <TableHead>偏离度</TableHead>
            <TableHead>标记价格</TableHead>
            <TableHead>信号</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rates.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8">
                暂无数据
              </TableCell>
            </TableRow>
          ) : (
            rates.map((item, index) => (
              <TableRow key={item.symbol}>
                <TableCell className="font-medium">#{index + 1}</TableCell>
                <TableCell>
                  <div className="font-medium">{item.symbol}</div>
                  <div className="text-muted-foreground text-sm">
                    {item.baseAsset}/{item.quoteAsset}
                  </div>
                </TableCell>
                <TableCell>
                  <div
                    className={`flex items-center gap-1 ${
                      item.isPositive ? "text-green-500" : "text-red-500"
                    }`}
                  >
                    {item.isPositive ? (
                      <TrendingUp className="h-4 w-4" />
                    ) : (
                      <TrendingDown className="h-4 w-4" />
                    )}
                    <span>{formatRate(item.fundingRate)}</span>
                  </div>
                </TableCell>
                <TableCell>{formatRate(item.averageRate)}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      Math.abs(item.deviation) > 50 ? "destructive" : "outline"
                    }
                  >
                    {item.deviation.toFixed(2)}%
                  </Badge>
                </TableCell>
                <TableCell>{formatPrice(item.markPrice)}</TableCell>
                <TableCell>
                  {item.isPositive ? (
                    <Badge variant="outline" className="text-orange-600">
                      <AlertTriangle className="mr-1 h-3 w-3" />
                      看涨堆积
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-blue-600">
                      <AlertTriangle className="mr-1 h-3 w-3" />
                      看跌堆积
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>资金费率异动榜</CardTitle>
          <Button onClick={fetchData} variant="outline" size="sm">
            刷新
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="positive" className="space-y-4">
          <TabsList>
            <TabsTrigger value="positive">
              正费率最高榜（看涨多头堆积）
            </TabsTrigger>
            <TabsTrigger value="negative">
              负费率最高榜（看跌空头堆积）
            </TabsTrigger>
          </TabsList>

          <TabsContent value="positive">
            {renderTable(positiveRates, "正费率最高榜")}
          </TabsContent>

          <TabsContent value="negative">
            {renderTable(negativeRates, "负费率最高榜")}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
