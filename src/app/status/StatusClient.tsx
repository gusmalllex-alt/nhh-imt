"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  Calendar as CalendarIcon,
  RefreshCw,
  Home,
  Activity,
  CheckCircle2,
  Clock,
  AlertCircle,
  PlayCircle,
  XCircle,
  FileDown,
  Info,
  Send,
  X,
  ClipboardList,
  User2,
  Building2,
  PhoneCall,
  Mail,
  MessageSquare,
  UserCircle2,
  Calendar,
  FileText,
  Loader2,
  Zap,
  Star,
  Sparkles,
  Check,
  Plus,
} from "lucide-react";
import { getRequests, addUserInformation, submitEvaluation } from "../actions/adminActions";
import { isSafeHttpUrl, maskEmail, maskPhone } from "@/lib/security";
import logo from "../../../public/nhh.png";

const STATUS_FILTER_OPTIONS = [
  "ทั้งหมด",
  "รอดำเนินการ",
  "ขอข้อมูลเพิ่ม",
  "รับเรื่อง",
  "กำลังดำเนินการ",
  "ดำเนินการเรียบร้อย",
  "ยกเลิก",
];

export default function StatusClient() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ทั้งหมด");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  // Evaluation States
  const [evalModalOpen, setEvalModalOpen] = useState(false);
  const [evaluatingReq, setEvaluatingReq] = useState<any | null>(null);
  const [accuracyScore, setAccuracyScore] = useState<number>(5);
  const [completenessScore, setCompletenessScore] = useState<number>(5);
  const [timelinessScore, setTimelinessScore] = useState<number>(5);
  const [suggestion, setSuggestion] = useState<string>("");
  const [isSubmittingEval, setIsSubmittingEval] = useState(false);
  const [evalSuccess, setEvalSuccess] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const fetchData = async () => {
    setLoading(true);
    setFetchError(null);
    const result = await getRequests();
    if (result.success) {
      setRequests(result.data || []);
    } else {
      setFetchError(result.message || "เกิดข้อผิดพลาดในการดึงข้อมูล");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchData();
    setIsRefreshing(false);
    setCurrentPage(1);
  };

  const sortedRequests = useMemo(() => {
    return [...requests].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return sortedRequests.filter((req) => {
      const matchesSearch =
        !q ||
        req.title?.toLowerCase().includes(q) ||
        req.requester_name?.toLowerCase().includes(q) ||
        req.department?.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "ทั้งหมด" || (req.status || "").trim() === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [sortedRequests, searchTerm, statusFilter]);

  const totalPages = Math.ceil(filteredRequests.length / rowsPerPage);
  const paginatedRequests = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return filteredRequests.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredRequests, currentPage]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      "ดำเนินการเรียบร้อย": "bg-emerald-600 text-white",
      "รอดำเนินการ": "bg-amber-500 text-white",
      "รับเรื่อง": "bg-sky-500 text-white",
      "กำลังดำเนินการ": "bg-blue-600 text-white",
      "ขอข้อมูลเพิ่ม": "bg-purple-600 text-white",
      "ยกเลิก": "bg-rose-600 text-white",
    };

    const icons: Record<string, React.ReactNode> = {
      "ดำเนินการเรียบร้อย": <CheckCircle2 className="w-3.5 h-3.5" />,
      "รอดำเนินการ": <Clock className="w-3.5 h-3.5" />,
      "รับเรื่อง": <PlayCircle className="w-3.5 h-3.5" />,
      "กำลังดำเนินการ": <Activity className="w-3.5 h-3.5" />,
      "ขอข้อมูลเพิ่ม": <AlertCircle className="w-3.5 h-3.5" />,
      "ยกเลิก": <XCircle className="w-3.5 h-3.5" />,
    };

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold shadow-sm whitespace-nowrap ${
          styles[status] || "bg-slate-500 text-white"
        }`}
      >
        {icons[status] || <Info className="w-3.5 h-3.5" />}
        {status}
      </span>
    );
  };

  const handleSubmitReply = async () => {
    if (!replyText.trim() || !selectedRequest) return;
    setIsSubmittingReply(true);
    const result = await addUserInformation(selectedRequest.id, replyText);
    if (result.success) {
      setIsModalOpen(false);
      setReplyText("");
      await handleRefresh();
      showToast("ส่งข้อมูลตอบกลับเรียบร้อยแล้ว");
    } else {
      showToast("เกิดข้อผิดพลาด: " + result.message);
    }
    setIsSubmittingReply(false);
  };

  const handleOpenEvaluation = (req: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEvaluatingReq(req);
    setAccuracyScore(5);
    setCompletenessScore(5);
    setTimelinessScore(5);
    setSuggestion("");
    setEvalSuccess(false);
    setEvalModalOpen(true);
  };

  const handleSubmitEvaluation = async () => {
    if (!evaluatingReq) return;
    setIsSubmittingEval(true);
    const res = await submitEvaluation({
      requestId: evaluatingReq.id,
      accuracyScore,
      completenessScore,
      timelinessScore,
      suggestion,
    });

    setIsSubmittingEval(false);
    if (res.success) {
      setEvalSuccess(true);
      setTimeout(() => {
        setEvalModalOpen(false);
        setEvalSuccess(false);
        handleRefresh();
      }, 1600);
    } else {
      showToast("ข้อผิดพลาด: " + res.message);
    }
  };

  const statCards = [
    { label: "ทั้งหมด", filter: "ทั้งหมด", count: requests.length, color: "text-slate-900", bg: "bg-white", dot: "bg-slate-400" },
    { label: "รอดำเนินการ", filter: "รอดำเนินการ", count: requests.filter((r) => r.status === "รอดำเนินการ").length, color: "text-amber-600", bg: "bg-amber-50/70", dot: "bg-amber-500" },
    { label: "ขอข้อมูลเพิ่ม", filter: "ขอข้อมูลเพิ่ม", count: requests.filter((r) => r.status === "ขอข้อมูลเพิ่ม").length, color: "text-purple-600", bg: "bg-purple-50/70", dot: "bg-purple-500" },
    { label: "กำลังทำ", filter: "กำลังดำเนินการ", count: requests.filter((r) => ["รับเรื่อง", "กำลังดำเนินการ"].includes(r.status)).length, color: "text-blue-600", bg: "bg-blue-50/70", dot: "bg-blue-500" },
    { label: "เรียบร้อย", filter: "ดำเนินการเรียบร้อย", count: requests.filter((r) => r.status === "ดำเนินการเรียบร้อย").length, color: "text-emerald-600", bg: "bg-emerald-50/70", dot: "bg-emerald-500" },
    { label: "ยกเลิก", filter: "ยกเลิก", count: requests.filter((r) => r.status === "ยกเลิก").length, color: "text-rose-600", bg: "bg-rose-50/70", dot: "bg-rose-500" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 bg-dot-slate font-sans text-slate-800 pb-12 overflow-x-hidden">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:max-w-sm z-[250] bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center justify-between gap-3 animate-fade-up">
          <span className="text-xs sm:text-sm font-bold">{toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <header className="bg-gradient-to-br from-[#003d24] via-[#004d30] to-[#0f172a] text-white pt-6 pb-16 md:py-12 relative overflow-hidden shadow-xl">
        <div className="absolute inset-0 bg-grid-pattern pointer-events-none" />
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-emerald-500/15 rounded-full blur-[90px] pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center p-2.5 shadow-xl border border-white/20 shrink-0">
                <Image
                  src={logo}
                  alt="โลโก้โรงพยาบาลหนองหาน"
                  width={56}
                  height={56}
                  className="object-contain"
                  priority
                />
              </div>
              <div>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-white transition-colors text-[11px] font-bold uppercase tracking-wider mb-1"
                >
                  <Home className="w-3.5 h-3.5" /> กลับหน้าแบบสำรวจ
                </Link>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                  ระบบติดตามสถานะคำขอ
                </h1>
                <p className="text-emerald-200/80 text-xs font-medium mt-0.5 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-emerald-400" /> Nonghan IMT Information Hub
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <Link
                href="/"
                className="flex-1 sm:flex-initial justify-center px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl font-bold transition-all flex items-center gap-2 text-xs sm:text-sm active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>ส่งคำขอใหม่</span>
              </Link>
              <button
                onClick={handleRefresh}
                className="flex-1 sm:flex-initial justify-center px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/30 active:scale-95 flex items-center gap-2 text-xs sm:text-sm"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
                <span>รีเฟรช</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 -mt-8">
        {/* Stats Summary Grid */}
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-lg shadow-slate-200/60 border border-slate-100 p-3 sm:p-4 mb-5 grid grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
          {statCards.map((card) => {
            const isSelected = statusFilter === card.filter;
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => {
                  setStatusFilter(card.filter);
                  setCurrentPage(1);
                }}
                className={`${card.bg} text-left rounded-2xl p-3 sm:p-4 border transition-all active:scale-95 ${
                  isSelected
                    ? "border-emerald-500 ring-2 ring-emerald-500/20 shadow-sm"
                    : "border-slate-100 hover:border-slate-200"
                }`}
              >
                <div className={`text-xl sm:text-2xl font-black ${card.color} tabular-nums`}>
                  {card.count}
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${card.dot} shrink-0`} />
                  <span className="text-[11px] font-bold text-slate-600 truncate">{card.label}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Search & Status Filter Bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-3 sm:p-4 mb-5 space-y-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all outline-none font-medium text-base sm:text-sm placeholder:text-slate-400 text-slate-900"
              placeholder="ค้นหาชื่อเรื่อง, ชื่อผู้แจ้ง หรือหน่วยงาน..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setCurrentPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5">
            {STATUS_FILTER_OPTIONS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  statusFilter === st
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Requests Container */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
          {loading ? (
            <div className="py-24 text-center">
              <Loader2 className="w-10 h-10 text-emerald-600 animate-spin mx-auto mb-3" />
              <p className="text-xs font-bold text-slate-500">กำลังดึงข้อมูลสถานะ...</p>
            </div>
          ) : fetchError ? (
            <div className="py-20 px-4 text-center">
              <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
              <div className="text-sm font-bold text-rose-900">{fetchError}</div>
              <p className="text-xs text-slate-500 mt-1">กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต</p>
            </div>
          ) : paginatedRequests.length === 0 ? (
            <div className="py-20 px-4 text-center text-slate-400 font-bold text-sm">
              ไม่พบข้อมูลคำขอที่ตรงกับเงื่อนไข
            </div>
          ) : (
            <>
              {/* Mobile Card View (< md) */}
              <div className="md:hidden divide-y divide-slate-100">
                {paginatedRequests.map((req, idx) => {
                  const reqNumber = filteredRequests.length - ((currentPage - 1) * rowsPerPage + idx);
                  return (
                    <div
                      key={req.id}
                      onClick={() => {
                        setSelectedRequest(req);
                        setIsModalOpen(true);
                      }}
                      className="p-4 active:bg-emerald-50/50 transition-colors cursor-pointer space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                          <span className="px-2 py-0.5 bg-slate-100 rounded-md text-slate-600">
                            #{reqNumber}
                          </span>
                          <span className="flex items-center gap-1">
                            <CalendarIcon className="w-3.5 h-3.5 text-emerald-600" />
                            {new Date(req.created_at).toLocaleDateString("th-TH")}
                          </span>
                        </div>
                        {getStatusBadge(req.status)}
                      </div>

                      <div>
                        <h3 className="font-extrabold text-slate-900 text-base leading-snug line-clamp-2">
                          {req.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[11px] font-bold rounded-md">
                            {req.type}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[11px] font-bold rounded-md ${
                              req.urgency === "ด่วนมาก"
                                ? "bg-rose-100 text-rose-700"
                                : req.urgency === "ด่วน"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {req.urgency}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 truncate">
                            {req.requester_name}
                          </div>
                          <div className="text-[11px] font-medium text-emerald-700 truncate">
                            {req.department}
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-2 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {req.status === "ดำเนินการเรียบร้อย" &&
                            (req.evaluation ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                                {(
                                  (req.evaluation.accuracy_score +
                                    req.evaluation.completeness_score +
                                    req.evaluation.timeliness_score) /
                                  3
                                ).toFixed(1)}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => handleOpenEvaluation(req, e)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 text-white shadow-sm active:scale-95"
                              >
                                <Star className="w-3.5 h-3.5 fill-white" />
                                ประเมิน
                              </button>
                            ))}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRequest(req);
                              setIsModalOpen(true);
                            }}
                            className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
                          >
                            รายละเอียด
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table View (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-100">
                      <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                        ลำดับ / วันที่
                      </th>
                      <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 w-[38%]">
                        หัวข้อเรื่อง
                      </th>
                      <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                        ผู้ขอรับบริการ
                      </th>
                      <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 text-center">
                        สถานะ
                      </th>
                      <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 text-center">
                        จัดการ
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedRequests.map((req, idx) => (
                      <tr
                        key={req.id}
                        className="group hover:bg-emerald-50/40 transition-colors cursor-pointer"
                        onClick={() => {
                          setSelectedRequest(req);
                          setIsModalOpen(true);
                        }}
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-slate-400 mb-1">
                              REQ#{filteredRequests.length - ((currentPage - 1) * rowsPerPage + idx)}
                            </span>
                            <div className="flex items-center gap-1.5 font-bold text-slate-800 text-sm">
                              <CalendarIcon className="w-4 h-4 text-emerald-600 opacity-70" />
                              {new Date(req.created_at).toLocaleDateString("th-TH")}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <h4 className="font-bold text-slate-900 text-sm group-hover:text-emerald-700 transition-colors line-clamp-2">
                            {req.title}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-1.5">
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-md">
                              {req.type}
                            </span>
                            <span
                              className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${
                                req.urgency === "ด่วนมาก"
                                  ? "bg-rose-100 text-rose-700"
                                  : req.urgency === "ด่วน"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-emerald-100 text-emerald-700"
                              }`}
                            >
                              {req.urgency}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-slate-500 text-xs shrink-0">
                              {req.requester_name?.substring(0, 1)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-800 text-sm truncate">
                                {req.requester_name}
                              </div>
                              <div className="text-emerald-700 font-semibold text-xs truncate">
                                {req.department}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex flex-col items-center gap-1.5">
                            {getStatusBadge(req.status)}
                            {req.status === "ดำเนินการเรียบร้อย" &&
                              (req.evaluation ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                                  ประเมินแล้ว (
                                  {(
                                    (req.evaluation.accuracy_score +
                                      req.evaluation.completeness_score +
                                      req.evaluation.timeliness_score) /
                                    3
                                  ).toFixed(1)}
                                  /5)
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => handleOpenEvaluation(req, e)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-sm transition-all active:scale-95"
                                >
                                  <Star className="w-3 h-3 fill-white" />
                                  แบบประเมินความพึงพอใจ
                                </button>
                              ))}
                          </div>
                        </td>
                        <td
                          className="px-6 py-4 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-center gap-2">
                            {req.status === "ดำเนินการเรียบร้อย" && !req.evaluation && (
                              <button
                                type="button"
                                onClick={(e) => handleOpenEvaluation(req, e)}
                                title="ทำแบบประเมินความพึงพอใจ"
                                className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-xl font-bold text-xs transition-all flex items-center gap-1"
                              >
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                                <span className="hidden lg:inline">ประเมิน</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRequest(req);
                                setIsModalOpen(true);
                              }}
                              title="ดูรายละเอียดคำขอ"
                              className="w-9 h-9 bg-slate-100 text-slate-500 rounded-xl hover:bg-emerald-600 hover:text-white transition-all flex items-center justify-center"
                            >
                              <Info className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Pagination */}
          <div className="px-4 sm:px-6 py-4 bg-slate-50 border-t border-slate-200/80 flex justify-between items-center">
            <div className="text-xs font-bold text-slate-500">
              หน้า <span className="text-emerald-700">{currentPage}</span> / {totalPages || 1} (ทั้งหมด{" "}
              {filteredRequests.length} รายการ)
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentPage === 1 || loading}
                onClick={() => handlePageChange(currentPage - 1)}
                className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl font-bold text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-all"
              >
                ย้อนกลับ
              </button>
              <button
                type="button"
                disabled={currentPage === totalPages || totalPages === 0 || loading}
                onClick={() => handlePageChange(currentPage + 1)}
                className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl font-bold text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-all"
              >
                ถัดไป
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* --- Detail Modal --- */}
      {isModalOpen && selectedRequest && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-fade-up border border-slate-100 max-h-[92vh] flex flex-col">
            <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/70 shrink-0">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
                  <FileText className="w-4 h-4" />
                </div>
                รายละเอียดคำขอ
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-200/60 rounded-full transition-colors text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-7 overflow-y-auto custom-scrollbar space-y-5 bg-slate-50/40 flex-1">
              {/* Title & Status */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                <div className="flex-1">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    หัวข้อที่แจ้ง
                  </div>
                  <h4 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                    {selectedRequest.title || "-"}
                  </h4>
                </div>
                <div className="shrink-0">{getStatusBadge(selectedRequest.status)}</div>
              </div>

              {/* Classification Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "ประเภทงาน", value: selectedRequest.type, icon: ClipboardList },
                  {
                    label: "ความเร่งด่วน",
                    value: selectedRequest.urgency,
                    icon: Zap,
                    color: selectedRequest.urgency === "ด่วนมาก" ? "text-rose-600" : "text-slate-800",
                  },
                  { label: "รอบข้อมูล", value: selectedRequest.frequency, icon: RefreshCw },
                  {
                    label: "ผู้รับผิดชอบ",
                    value: selectedRequest.assigned_to || "รอดำเนินการ",
                    icon: UserCircle2,
                    color: "text-emerald-700",
                  },
                ].map((item, i) => (
                  <div key={i} className="bg-white p-3.5 rounded-2xl border border-slate-200/70">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                      {item.label}
                    </span>
                    <div
                      className={`text-xs sm:text-sm font-extrabold flex items-center gap-1.5 ${
                        item.color || "text-slate-800"
                      }`}
                    >
                      <item.icon className="w-3.5 h-3.5 opacity-50 shrink-0" />
                      <span className="truncate">{item.value || "-"}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Dates Grid */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="bg-white p-3.5 border border-slate-200/70 rounded-2xl">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 mb-1">
                    <Calendar className="w-3 h-3" /> วันที่แจ้ง
                  </div>
                  <div className="text-xs font-extrabold text-slate-900">
                    {selectedRequest.created_at
                      ? new Date(selectedRequest.created_at).toLocaleDateString("th-TH")
                      : "-"}
                  </div>
                </div>
                <div className="bg-sky-50/70 p-3.5 border border-sky-100 rounded-2xl">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-sky-700 mb-1">
                    <PlayCircle className="w-3 h-3" /> วันที่รับงาน
                  </div>
                  <div className="text-xs font-extrabold text-sky-900">
                    {selectedRequest.date_received
                      ? new Date(selectedRequest.date_received).toLocaleDateString("th-TH")
                      : "ยังไม่รับเรื่อง"}
                  </div>
                </div>
                <div className="bg-emerald-50/70 p-3.5 border border-emerald-100 rounded-2xl">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 mb-1">
                    <CheckCircle2 className="w-3 h-3" /> กำหนดเสร็จ
                  </div>
                  <div className="text-xs font-extrabold text-emerald-900">
                    {selectedRequest.due_date
                      ? new Date(selectedRequest.due_date).toLocaleDateString("th-TH")
                      : "-"}
                  </div>
                </div>
              </div>

              {/* Condition & File */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
                <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5 mb-2.5">
                  <Info className="w-4 h-4 text-emerald-600" /> เงื่อนไข / คำอธิบายเพิ่มเติม
                </div>
                <div className="text-sm text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 leading-relaxed whitespace-pre-wrap">
                  {selectedRequest.condition || "ไม่ได้ระบุรายละเอียด"}
                </div>

                {isSafeHttpUrl(selectedRequest.file_url) && (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <a
                      href={selectedRequest.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-xl font-bold text-xs hover:bg-emerald-700 transition-all shadow-sm"
                    >
                      <FileDown className="w-4 h-4" />
                      ดาวน์โหลดไฟล์แนบ
                    </a>
                  </div>
                )}
              </div>

              {/* Admin Reply Area */}
              {selectedRequest.status === "ขอข้อมูลเพิ่ม" && (
                <div className="bg-gradient-to-br from-[#003820] to-[#0f172a] text-white rounded-2xl p-5 sm:p-6 shadow-lg space-y-4">
                  <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs uppercase tracking-wider">
                    <MessageSquare className="w-4 h-4" /> ข้อความจากเจ้าหน้าที่ IT
                  </div>
                  <div className="text-sm font-medium leading-relaxed bg-white/10 p-4 rounded-xl border border-white/10">
                    &ldquo;
                    {selectedRequest.admin_note ||
                      "เจ้าหน้าที่ต้องการข้อมูลเพิ่มเติมครับ กรุณาตอบกลับ"}
                    &rdquo;
                  </div>

                  <div className="space-y-2.5">
                    <label className="text-xs font-bold text-emerald-200 block">
                      พิมพ์ข้อมูลเพื่อตอบกลับเจ้าหน้าที่
                    </label>
                    <textarea
                      className="w-full bg-white/10 border border-white/15 rounded-xl p-3.5 text-white font-medium outline-none focus:bg-white/15 focus:border-emerald-400 transition-all min-h-[110px] text-base sm:text-sm placeholder:text-white/40"
                      placeholder="ระบุรายละเอียดเพิ่มเติมที่เจ้าหน้าที่ขอที่นี่..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                    />
                    <button
                      type="button"
                      disabled={!replyText.trim() || isSubmittingReply}
                      onClick={handleSubmitReply}
                      className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2"
                    >
                      {isSubmittingReply ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-4 h-4" /> ส่งข้อมูลตอบกลับ
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Evaluation Box */}
              {selectedRequest.status === "ดำเนินการเรียบร้อย" && (
                <div className="bg-amber-50/70 rounded-2xl p-5 border border-amber-200/80">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-amber-800 font-extrabold text-xs mb-1">
                        <Sparkles className="w-4 h-4 text-amber-500" />{" "}
                        แบบประเมินความพึงพอใจการให้บริการ
                      </div>
                      <p className="text-xs text-slate-600 font-medium">
                        {selectedRequest.evaluation
                          ? "ท่านได้ทำการประเมินความพึงพอใจสำหรับคำขอนี้เรียบร้อยแล้ว"
                          : "งานของท่านดำเนินการเรียบร้อยแล้ว ขอความกรุณาประเมินความพึงพอใจ"}
                      </p>
                    </div>
                    {selectedRequest.evaluation ? (
                      <div className="bg-white px-4 py-2 rounded-xl border border-amber-200 flex items-center gap-2 shrink-0">
                        <span className="text-sm font-black text-amber-600">
                          {(
                            (selectedRequest.evaluation.accuracy_score +
                              selectedRequest.evaluation.completeness_score +
                              selectedRequest.evaluation.timeliness_score) /
                            3
                          ).toFixed(1)}{" "}
                          / 5
                        </span>
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setIsModalOpen(false);
                          handleOpenEvaluation(selectedRequest);
                        }}
                        className="w-full sm:w-auto px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 shrink-0"
                      >
                        <Star className="w-4 h-4 fill-white" />
                        ทำแบบประเมินความพึงพอใจ
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Requester Info (Masked PII for OWASP A02) */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
                <div className="flex items-center gap-2 text-slate-500 font-bold text-xs mb-4">
                  <UserCircle2 className="w-4 h-4" /> ข้อมูลผู้ขอรับบริการ
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {[
                    { label: "ชื่อ-สกุล", value: selectedRequest.requester_name, icon: User2 },
                    { label: "หน่วยงาน", value: selectedRequest.department, icon: Building2 },
                    { label: "โทรศัพท์", value: maskPhone(selectedRequest.phone), icon: PhoneCall },
                    { label: "อีเมล", value: maskEmail(selectedRequest.email), icon: Mail },
                  ].map((info, i) => (
                    <div key={i} className="bg-slate-50 p-3 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-400 block mb-0.5">
                        {info.label}
                      </span>
                      <div className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5 truncate">
                        <info.icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{info.value || "-"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-7 py-4 bg-white border-t border-slate-100 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-full sm:w-auto px-8 py-3 bg-slate-900 text-white rounded-xl font-bold text-xs hover:bg-slate-800 transition-all"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- Evaluation Rating Modal --- */}
      {evalModalOpen && evaluatingReq && (
        <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-fade-up border border-amber-100 max-h-[92vh] flex flex-col">
            <div className="px-5 sm:px-7 py-4 bg-gradient-to-r from-amber-500 via-amber-600 to-emerald-700 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Star className="w-5 h-5 fill-white text-white" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold leading-tight">
                    แบบประเมินความพึงพอใจ
                  </h3>
                  <p className="text-amber-100 text-xs font-medium">
                    การขอรับบริการข้อมูลสารสนเทศ (IMT)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEvalModalOpen(false)}
                className="p-2 hover:bg-white/20 rounded-full text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-amber-50/70 px-5 sm:px-7 py-3 border-b border-amber-100 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-amber-800/70 block">
                  เรื่องที่ขอรับบริการ
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-slate-900 truncate block">
                  {evaluatingReq.title}
                </span>
              </div>
              <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg shrink-0">
                {evaluatingReq.department}
              </span>
            </div>

            <div className="p-5 sm:p-7 space-y-4 overflow-y-auto custom-scrollbar flex-1">
              {evalSuccess ? (
                <div className="py-10 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 mb-3">
                    <Check className="w-8 h-8" />
                  </div>
                  <h4 className="text-xl font-extrabold text-slate-900 mb-1">
                    ขอบพระคุณสำหรับข้อเสนอแนะ!
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-sm">
                    ระบบได้บันทึกการประเมินความพึงพอใจของท่านเรียบร้อยแล้ว
                  </p>
                </div>
              ) : (
                <>
                  {[
                    {
                      title: "1. ด้านความถูกต้องของข้อมูล",
                      desc: "ความถูกต้องตามเงื่อนไขที่ระบุ",
                      score: accuracyScore,
                      setScore: setAccuracyScore,
                    },
                    {
                      title: "2. ด้านความครบถ้วนของข้อมูล",
                      desc: "ความสมบูรณ์ครบถ้วนของรายงาน",
                      score: completenessScore,
                      setScore: setCompletenessScore,
                    },
                    {
                      title: "3. ด้านความทันเวลา",
                      desc: "ความรวดเร็วและทันต่อเวลาที่กำหนด",
                      score: timelinessScore,
                      setScore: setTimelinessScore,
                    },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2.5"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="text-xs sm:text-sm font-extrabold text-slate-800">
                            {item.title} <span className="text-rose-500">*</span>
                          </div>
                          <div className="text-[11px] text-slate-500">{item.desc}</div>
                        </div>
                        <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 shrink-0">
                          {item.score}/5
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => item.setScore(star)}
                            className={`flex-1 py-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all ${
                              item.score >= star
                                ? "bg-amber-400/15 border-2 border-amber-400 text-amber-700"
                                : "bg-white border border-slate-200 text-slate-400"
                            }`}
                          >
                            <Star
                              className={`w-5 h-5 ${
                                item.score >= star
                                  ? "fill-amber-400 text-amber-500"
                                  : "text-slate-300"
                              }`}
                            />
                            <span className="text-[10px] font-bold">{star}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="space-y-1.5">
                    <label className="text-xs sm:text-sm font-extrabold text-slate-800 flex items-center justify-between">
                      <span>4. ข้อเสนอแนะเพิ่มเติม</span>
                      <span className="text-[11px] font-medium text-slate-400">(ไม่บังคับ)</span>
                    </label>
                    <textarea
                      rows={3}
                      value={suggestion}
                      onChange={(e) => setSuggestion(e.target.value)}
                      maxLength={1000}
                      placeholder="ระบุข้อเสนอแนะ..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-base sm:text-sm font-medium text-slate-800 outline-none focus:bg-white focus:border-amber-500 resize-none"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={isSubmittingEval}
                    onClick={handleSubmitEvaluation}
                    className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-white rounded-xl font-extrabold text-sm shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    {isSubmittingEval ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        กำลังส่งผลการประเมิน...
                      </>
                    ) : (
                      <>
                        <Star className="w-4 h-4 fill-white" />
                        ส่งแบบประเมินความพึงพอใจ
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-10 py-8 border-t border-slate-200 text-center px-4">
        <div className="max-w-7xl mx-auto space-y-2">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
            NONGHAN HOSPITAL · IMT INFORMATION HUB
          </p>
          <p className="text-[11px] font-medium text-slate-400">
            พัฒนาโดย <span className="text-emerald-700 font-bold">กลุ่มงานสุขภาพดิจิทัล</span> · โรงพยาบาลหนองหาน
          </p>
        </div>
      </footer>
    </div>
  );
}
