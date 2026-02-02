"use client";

import React, { useEffect, useState } from "react";
import { DashboardPageWrapper } from "../dashboard/_components/dashboard-page-wrapper";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Edit, ToggleLeft, ToggleRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AlertRule {
  id: string;
  name: string;
  conditions: Array<{
    type: string;
    operator: string;
    value: number;
    period?: string;
    rankThreshold?: number;
  }>;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function AlertsPage() {
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null);

  const fetchRules = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/alerts/rules");
      const result = await response.json();
      if (result.success) {
        setRules(result.data);
      }
    } catch (error) {
      console.error("Failed to fetch rules:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleToggle = async (id: string, enabled: boolean) => {
    try {
      const response = await fetch(`/api/alerts/rules/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !enabled }),
      });
      if (response.ok) {
        fetchRules();
      }
    } catch (error) {
      console.error("Failed to toggle rule:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确定要删除这个警报规则吗？")) return;

    try {
      const response = await fetch(`/api/alerts/rules/${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        fetchRules();
      }
    } catch (error) {
      console.error("Failed to delete rule:", error);
    }
  };

  return (
    <DashboardPageWrapper title="警报规则管理">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>警报规则</CardTitle>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  新建规则
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingRule ? "编辑规则" : "新建规则"}
                  </DialogTitle>
                  <DialogDescription>
                    创建自定义警报规则，当条件满足时自动发送通知
                  </DialogDescription>
                </DialogHeader>
                <AlertRuleForm
                  rule={editingRule}
                  onSuccess={() => {
                    setDialogOpen(false);
                    setEditingRule(null);
                    fetchRules();
                  }}
                />
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">加载中...</div>
          ) : rules.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              暂无警报规则
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>名称</TableHead>
                  <TableHead>条件</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rules.map((rule) => (
                  <TableRow key={rule.id}>
                    <TableCell className="font-medium">{rule.name}</TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {rule.conditions.map((cond, idx) => (
                          <Badge key={idx} variant="outline" className="mr-1">
                            {cond.type} {cond.operator} {cond.value}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggle(rule.id, rule.enabled)}
                      >
                        {rule.enabled ? (
                          <ToggleRight className="h-5 w-5 text-green-500" />
                        ) : (
                          <ToggleLeft className="h-5 w-5 text-gray-400" />
                        )}
                      </Button>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingRule(rule);
                            setDialogOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(rule.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </DashboardPageWrapper>
  );
}

function AlertRuleForm({
  rule,
  onSuccess,
}: {
  rule: AlertRule | null;
  onSuccess: () => void;
}) {
  const [name, setName] = useState(rule?.name || "");
  const [enabled, setEnabled] = useState(rule?.enabled ?? true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const conditions = [
      {
        type: "priceChange",
        operator: ">",
        value: 10,
        period: "24h",
      },
    ]; // 简化示例

    try {
      const url = rule
        ? `/api/alerts/rules/${rule.id}`
        : "/api/alerts/rules";
      const method = rule ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, conditions, enabled }),
      });

      if (response.ok) {
        onSuccess();
      }
    } catch (error) {
      console.error("Failed to save rule:", error);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">规则名称</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="flex items-center space-x-2">
        <input
          type="checkbox"
          id="enabled"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="h-4 w-4"
        />
        <Label htmlFor="enabled">启用</Label>
      </div>
      <Button type="submit" className="w-full">
        {rule ? "更新" : "创建"}
      </Button>
    </form>
  );
}
