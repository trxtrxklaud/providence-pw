import React from 'react';
import { Calendar, CheckCircle2, Clock, XCircle, AlertCircle } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

export interface ChildAttendanceTabProps {
  childName: string;
  attendance?: {
    percentage?: number;
    presentDays?: number;
    absentDays?: number;
    lateDays?: number;
    records?: Array<{ date: string; status: string; note?: string }>;
  } | null;
}

export const ChildAttendanceTab: React.FC<ChildAttendanceTabProps> = ({ childName, attendance }) => {
  const records = attendance?.records ?? [];
  const percentage = attendance?.percentage ?? 0;
  const lateDays = attendance?.lateDays ?? 0;
  const absentDays = attendance?.absentDays ?? 0;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'present':
        return (
          <Badge variant="success" size="sm">
            <CheckCircle2 className="w-3 h-3" /> حاضر
          </Badge>
        );
      case 'late':
        return (
          <Badge variant="warning" size="sm">
            <Clock className="w-3 h-3" /> متأخر
          </Badge>
        );
      case 'excused':
        return (
          <Badge variant="info" size="sm">
            <AlertCircle className="w-3 h-3" /> معذور
          </Badge>
        );
      case 'absent':
      default:
        return (
          <Badge variant="danger" size="sm">
            <XCircle className="w-3 h-3" /> غائب
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      <div className="grid grid-cols-3 gap-3">
        <Card className="text-center p-3.5 bg-emerald-50/50 border-emerald-100">
          <span className="text-xl font-black text-emerald-700">{percentage}%</span>
          <p className="text-[11px] font-bold text-emerald-800/80 mt-0.5">نسبة الحضور</p>
        </Card>
        <Card className="text-center p-3.5 bg-amber-50/50 border-amber-100">
          <span className="text-xl font-black text-amber-700">{lateDays}</span>
          <p className="text-[11px] font-bold text-amber-800/80 mt-0.5">حالات التأخر</p>
        </Card>
        <Card className="text-center p-3.5 bg-purple-50/50 border-purple-100">
          <span className="text-xl font-black text-purple-700">{absentDays}</span>
          <p className="text-[11px] font-bold text-purple-800/80 mt-0.5">الغياب</p>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
          <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-orange-500" />
            سجل الحضور — {childName}
          </h4>
        </div>

        {records.length === 0 ? (
          <EmptyState
            icon={<Calendar className="w-8 h-8" />}
            title="لا توجد بيانات حضور بعد"
            description="لم يتم تسجيل any سجلات حضور لهذا التلميذ."
            compact
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {records.map((rec, index) => (
              <div key={index} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-slate-600 font-semibold">{rec.date}</span>
                  {rec.note && <span className="text-[11px] text-slate-400">({rec.note})</span>}
                </div>
                <div>{getStatusBadge(rec.status)}</div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
