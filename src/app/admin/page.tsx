"use client";

import { useState, useEffect, Suspense } from "react";
import { getRequests } from "../actions/adminActions";
import { AlertCircle, Loader2, ListTodo, PieChart, Star, RefreshCw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import RequestTable from "./RequestTable";
import AdminDashboardView from "./AdminDashboardView";
import EvaluationDashboardView from "./EvaluationDashboardView";

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center p-16">
          <Loader2 className="animate-spin text-emerald-600 w-9 h-9" />
        </div>
      }
    >
      <AdminPageContent />
    </Suspense>
  );
}

function AdminPageContent() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const searchParams = useSearchParams();
  const view = searchParams.get("view");
  const activeTab =
    view === "requests" ? "requests" : view === "evaluations" ? "evaluations" : "dashboard";

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getRequests();
      if (result.success) {
        setRequests(result.data || []);
      } else {
        setError(result.message || "ไม่สามารถโหลดข้อมูลได้");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการเชื่อมต่อ";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[340px] p-8 bg-white rounded-3xl border border-slate-100 shadow-sm">
        <Loader2 className="w-10 h-10 text-emerald-600 animate-spin mb-3" />
        <p className="text-slate-500 font-bold text-sm">กำลังโหลดข้อมูล...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[340px] p-8 bg-white rounded-3xl border border-rose-100 shadow-sm text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mb-3" />
        <h2 className="text-xl font-extrabold text-slate-900 mb-1">ไม่สามารถโหลดข้อมูลได้</h2>
        <p className="text-slate-500 text-sm mb-5 max-w-md">{error}</p>
        <button
          type="button"
          onClick={fetchData}
          className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 transition-all"
        >
          ลองใหม่อีกครั้ง
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-700 border border-emerald-100 shrink-0">
            {activeTab === "dashboard" ? (
              <PieChart className="w-5 h-5" />
            ) : activeTab === "evaluations" ? (
              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
            ) : (
              <ListTodo className="w-5 h-5" />
            )}
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {activeTab === "dashboard"
                ? "แดชบอร์ดสรุปผล"
                : activeTab === "evaluations"
                ? "แบบประเมินความพึงพอใจ"
                : "รายการคำขอทั้งหมด"}
            </h2>
            <p className="text-emerald-700 font-bold text-[11px] uppercase tracking-wider mt-0.5">
              {activeTab === "dashboard"
                ? "Overview & Analytics"
                : activeTab === "evaluations"
                ? "Satisfaction Survey & Feedback"
                : "Request Management"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchData}
          className="self-end sm:self-auto inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-all active:scale-95"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>อัปเดตข้อมูล</span>
        </button>
      </div>

      {/* Main Content */}
      <div>
        {activeTab === "dashboard" ? (
          <AdminDashboardView requests={requests} />
        ) : activeTab === "evaluations" ? (
          <EvaluationDashboardView requests={requests} />
        ) : (
          <RequestTable initialRequests={requests} />
        )}
      </div>
    </div>
  );
}
