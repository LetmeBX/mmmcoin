"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

interface FiltersProps {
  filters: {
    period: "1h" | "4h" | "12h" | "24h" | "7d";
    category?: "large" | "mid" | "small";
    minVolume: string;
    sortBy: string;
  };
  onFiltersChange: (filters: FiltersProps["filters"]) => void;
}

export function Filters({ filters, onFiltersChange }: FiltersProps) {
  const handleChange = (key: keyof FiltersProps["filters"], value: any) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  const handleReset = () => {
    onFiltersChange({
      period: "24h",
      category: undefined,
      minVolume: "",
      sortBy: "priceChange24h",
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>筛选条件</CardTitle>
          <Button variant="outline" size="sm" onClick={handleReset}>
            <RefreshCw className="mr-2 h-4 w-4" />
            重置
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {/* 时间周期 */}
          <div className="space-y-2">
            <Label htmlFor="period">时间周期</Label>
            <Select
              value={filters.period}
              onValueChange={(value) =>
                handleChange("period", value as FiltersProps["filters"]["period"])
              }
            >
              <SelectTrigger id="period">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1h">1小时</SelectItem>
                <SelectItem value="4h">4小时</SelectItem>
                <SelectItem value="12h">12小时</SelectItem>
                <SelectItem value="24h">24小时</SelectItem>
                <SelectItem value="7d">7天</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 市值范围 */}
          <div className="space-y-2">
            <Label htmlFor="category">市值范围</Label>
            <Select
              value={filters.category || "all"}
              onValueChange={(value) =>
                handleChange("category", value === "all" ? undefined : (value as any))
              }
            >
              <SelectTrigger id="category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="large">巨市值</SelectItem>
                <SelectItem value="mid">大中市值</SelectItem>
                <SelectItem value="small">小市值</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 交易量阈值 */}
          <div className="space-y-2">
            <Label htmlFor="minVolume">最低交易量 (USD)</Label>
            <Input
              id="minVolume"
              type="number"
              placeholder="例如: 1000000"
              value={filters.minVolume}
              onChange={(e) => handleChange("minVolume", e.target.value)}
            />
          </div>

          {/* 排序方式 */}
          <div className="space-y-2">
            <Label htmlFor="sortBy">排序方式</Label>
            <Select
              value={filters.sortBy}
              onValueChange={(value) => handleChange("sortBy", value)}
            >
              <SelectTrigger id="sortBy">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={`priceChange${filters.period}`}>
                  涨跌幅
                </SelectItem>
                <SelectItem value="volume24h">交易量</SelectItem>
                <SelectItem value="marketCap">市值</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
