"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  PlayCircle,
  XCircle,
  Search,
  Download,
  User,
  FileText,
  Loader2,
  Calendar,
  Pencil,
  X,
  Activity,
  ListTodo,
  Building2,
  PhoneCall,
  Mail,
  Info,
  ClipboardList,
  UserCircle2,
  Trash2,
} from "lucide-react";
import { updateRequestStatus, deleteRequest } from "../actions/adminActions";
import { isSafeHttpUrl } from "@/lib/security";

const STATUS_FILTERS = [
  "ทั้งหมด",
  "รอดำเนินการ",
  "รับเรื่อง",
  "กำลังดำเนินการ",
  "ขอข้อมูลเพิ่ม",
  "ดำเนินการเรียบร้อย",
  "ยกเลิก",
];

const STAFF_LIST = [
  "นายสิริวัชร ภวะภูตานนท์",
  "นายสุทธิชัย ลำพุทธา",
  "นายเจริญราษฏร์ ลิศรี",
  "นายณภัทร ตันสกุล",
  "นายศุภชัย สุนารักษ์",
];

export default function RequestTable({ initialRequests }: { initialRequests: any[] }) {
  const [requests, setRequests] = useState(initialRequests);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ทั้งหมด");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modals State
  const [selectedReq, setSelectedReq] = useState<any | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [editFormData, setEditFormData] = useState({
    status: "",
    assigned_to: "",
    admin_note: "",
    dateReceived: "",
    dateCompleted: "",
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const filteredRequests = requests.filter((req) => {
    const q = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !q ||
      req.title?.toLowerCase().includes(q) ||
      req.requester_name?.toLowerCase().includes(q) ||
      req.department?.toLowerCase().includes(q);
    const reqStatusTrimmed = req.status ? req.status.trim() : "";
    const matchesStatus = statusFilter === "ทั้งหมด" || reqStatusTrimmed === statusFilter.trim();
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredRequests.length / rowsPerPage);
  const paginatedRequests = filteredRequests.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const openDetailModal = (req: any) => {
    setSelectedReq(req);
    setIsDetailModalOpen(true);
  };

  const openEditModal = (req: any) => {
    setSelectedReq(req);
    setEditFormData({
      status: req.status || "รอดำเนินการ",
      assigned_to: req.assigned_to || "",
      admin_note: req.admin_note || "",
      dateReceived: req.date_received ? req.date_received.split("T")[0] : "",
      dateCompleted: req.due_date ? req.due_date.split("T")[0] : "",
    });
    setIsDetailModalOpen(false);
    setIsEditModalOpen(true);
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`ยืนยันการลบคำขอเรื่อง: "${title}"?\nข้อมูลนี้จะถูกลบถาวรจากฐานข้อมูล`)) return;

    setUpdatingId(id);
    try {
      const result = await deleteRequest(id);
      if (result.success) {
        setRequests((prev) => prev.filter((r) => r.id !== id));
        showToast("ลบรายการเรียบร้อยแล้ว");
      } else {
        showToast("ข้อผิดพลาด: " + result.message);
      }
    } catch {
      showToast("ไม่สามารถลบรายการได้");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleUpdateSubmit = async () => {
    if (!selectedReq) return;
    setUpdatingId(selectedReq.id);

    try {
      const result = await updateRequestStatus(selectedReq.id, editFormData);
      if (result.success) {
        setRequests((prev) =>
          prev.map((r) =>
            r.id === selectedReq.id
              ? {
                  ...r,
                  status: editFormData.status,
                  assigned_to: editFormData.assigned_to,
                  admin_note: editFormData.admin_note,
                  date_received: editFormData.dateReceived,
                  due_date: editFormData.dateCompleted,
                }
              : r
          )
        );
        setIsEditModalOpen(false);
        setSelectedReq({
          ...selectedReq,
          ...editFormData,
          date_received: editFormData.dateReceived,
          due_date: editFormData.dateCompleted,
        });
        showToast("อัปเดตสถานะงานเรียบร้อยแล้ว");
      } else {
        showToast("ข้อผิดพลาด: " + result.message);
      }
    } catch {
      showToast("ไม่สามารถอัปเดตข้อมูลได้");
    } finally {
      setUpdatingId(null);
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
      "ดำเนินการเรียบร้อย": <CheckCircle2 className="w-3 h-3" />,
      "รอดำเนินการ": <Clock className="w-3 h-3" />,
      "รับเรื่อง": <PlayCircle className="w-3 h-3" />,
      "กำลังดำเนินการ": <Activity className="w-3 h-3" />,
      "ขอข้อมูลเพิ่ม": <AlertCircle className="w-3 h-3" />,
      "ยกเลิก": <XCircle className="w-3 h-3" />,
    };

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold shadow-sm whitespace-nowrap ${
          styles[status] || "bg-slate-500 text-white"
        }`}
      >
        {icons[status] || <Info className="w-3 h-3" />}
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:max-w-sm z-[250] bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center justify-between gap-3 animate-fade-up">
          <span className="text-xs sm:text-sm font-bold">{toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="ค้นหาเรื่อง, ผู้ขอ, แผนก..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm font-medium outline-none focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all text-slate-800 placeholder:text-slate-400"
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
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setStatusFilter(status);
                setCurrentPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                statusFilter === status
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Main Container */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden flex flex-col">
        {/* Toolbar */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-emerald-600 rounded-xl flex items-center justify-center text-white">
              <ListTodo className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-none">
                การจัดการคำขอ
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">
                Request Workflow
              </p>
            </div>
          </div>

          <div className="text-xs font-bold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            <span>{filteredRequests.length} รายการ</span>
          </div>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="py-20 text-center text-slate-400 font-bold text-sm">ไม่พบข้อมูลคำขอ</div>
        ) : (
          <>
            {/* Mobile Card List (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {paginatedRequests.map((req: any, idx: number) => (
                <div
                  key={req.id}
                  onClick={() => openDetailModal(req)}
                  className="p-4 active:bg-emerald-50/40 transition-colors cursor-pointer space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-400">
                      REQ#{(currentPage - 1) * rowsPerPage + idx + 1} •{" "}
                      {req.created_at
                        ? new Date(req.created_at).toLocaleDateString("th-TH")
                        : "-"}
                    </span>
                    {getStatusBadge(req.status)}
                  </div>

                  <h4 className="font-extrabold text-slate-900 text-sm leading-snug line-clamp-2">
                    {req.title}
                  </h4>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 truncate">
                        {req.requester_name}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{req.department}</div>
                    </div>

                    <div
                      className="flex items-center gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openEditModal(req)}
                        className="px-3 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl text-xs font-bold flex items-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" /> อัปเดต
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(req.id, req.title)}
                        className="p-2 bg-rose-50 text-rose-600 rounded-xl"
                        aria-label="ลบคำขอ"
                      >
                        {updatingId === req.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/60 border-b border-slate-100">
                    <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      วันที่ / เรื่องคำขอ
                    </th>
                    <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      ผู้ติดต่อ / แผนก
                    </th>
                    <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 text-center">
                      ความเร่งด่วน
                    </th>
                    <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 text-center">
                      สถานะ
                    </th>
                    <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 text-right">
                      จัดการ
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedRequests.map((req: any, idx: number) => (
                    <tr
                      key={req.id}
                      className="group hover:bg-emerald-50/40 transition-colors cursor-pointer"
                      onClick={() => openDetailModal(req)}
                    >
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-[11px] font-bold text-slate-400 mb-1">
                            REQ#{(currentPage - 1) * rowsPerPage + idx + 1} •{" "}
                            {req.created_at
                              ? new Date(req.created_at).toLocaleDateString("th-TH")
                              : "-"}
                          </span>
                          <span className="text-sm font-bold text-slate-900 line-clamp-1">
                            {req.title}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center font-bold text-slate-500 text-xs shrink-0">
                            {req.requester_name?.substring(0, 1) || "?"}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-800 truncate">
                              {req.requester_name}
                            </div>
                            <div className="text-xs font-medium text-slate-500 truncate">
                              {req.department}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                            req.urgency === "ด่วนมาก"
                              ? "border-rose-200 text-rose-700 bg-rose-50"
                              : req.urgency === "ด่วน"
                              ? "border-amber-200 text-amber-700 bg-amber-50"
                              : "border-emerald-200 text-emerald-700 bg-emerald-50"
                          }`}
                        >
                          {req.urgency}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">{getStatusBadge(req.status)}</td>
                      <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDetailModal(req)}
                            className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-emerald-600 transition-colors"
                            title="ดูรายละเอียด"
                          >
                            <Info className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(req)}
                            className="p-2 hover:bg-amber-50 rounded-lg text-slate-400 hover:text-amber-600 transition-colors"
                            title="แก้ไข/อัปเดตงาน"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(req.id, req.title)}
                            className="p-2 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
                            title="ลบรายการ"
                          >
                            {updatingId === req.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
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
        <div className="px-4 sm:px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold text-slate-500">แสดง</span>
            <select
              className="bg-white border border-slate-200 text-slate-900 text-xs font-bold rounded-xl px-3 py-1.5 outline-none"
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              <option value={5}>5 รายการ</option>
              <option value={10}>10 รายการ</option>
              <option value={20}>20 รายการ</option>
            </select>
            <span className="text-xs font-bold text-slate-500">
              หน้า {currentPage}/{totalPages || 1}
            </span>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button
              type="button"
              disabled={currentPage === 1 || paginatedRequests.length === 0}
              onClick={() => handlePageChange(currentPage - 1)}
              className="flex-1 sm:flex-initial px-4 py-2 bg-white border border-slate-200 rounded-xl font-bold text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              ย้อนกลับ
            </button>
            <button
              type="button"
              disabled={currentPage === totalPages || totalPages === 0}
              onClick={() => handlePageChange(currentPage + 1)}
              className="flex-1 sm:flex-initial px-4 py-2 bg-white border border-slate-200 rounded-xl font-bold text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              หน้าถัดไป
            </button>
          </div>
        </div>
      </div>

      {/* --- Detail Modal --- */}
      {isDetailModalOpen && selectedReq && (
        <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-fade-up border border-slate-100 max-h-[92vh] flex flex-col">
            <div className="px-5 sm:px-7 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/70 shrink-0">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
                  <FileText className="w-4 h-4" />
                </div>
                รายละเอียดคำขอ
              </h3>
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="p-2 hover:bg-slate-200/60 rounded-full text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-7 overflow-y-auto custom-scrollbar space-y-5 bg-slate-50/40 flex-1">
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                <div className="flex-1">
                  <div className="text-[11px] font-bold text-slate-400 uppercase mb-1">
                    หัวข้อที่แจ้ง
                  </div>
                  <h4 className="text-lg font-extrabold text-slate-900 leading-snug">
                    {selectedReq.title || "-"}
                  </h4>
                </div>
                <div className="shrink-0">{getStatusBadge(selectedReq.status)}</div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 block mb-1">ประเภทงาน</span>
                  <div className="text-xs sm:text-sm font-bold text-slate-800">
                    {selectedReq.type || "-"}
                  </div>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 block mb-1">ความเร่งด่วน</span>
                  <div
                    className={`text-xs sm:text-sm font-bold ${
                      selectedReq.urgency === "ด่วนมาก" ? "text-rose-600" : "text-slate-800"
                    }`}
                  >
                    {selectedReq.urgency || "-"}
                  </div>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 block mb-1">ความถี่</span>
                  <div className="text-xs sm:text-sm font-bold text-slate-800">
                    {selectedReq.frequency || "-"}
                  </div>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 block mb-1">ผู้รับผิดชอบ</span>
                  <div className="text-xs sm:text-sm font-bold text-emerald-700 truncate">
                    {selectedReq.assigned_to || "รอดำเนินการ"}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-white p-3.5 border border-slate-200/70 rounded-2xl">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 mb-1">
                    <Calendar className="w-3 h-3" /> ส่งคำขอ
                  </div>
                  <div className="text-xs font-bold text-slate-800">
                    {selectedReq.created_at
                      ? new Date(selectedReq.created_at).toLocaleDateString("th-TH")
                      : "-"}
                  </div>
                </div>
                <div className="bg-sky-50/70 p-3.5 border border-sky-100 rounded-2xl">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-sky-700 mb-1">
                    <PlayCircle className="w-3 h-3" /> รับเรื่อง
                  </div>
                  <div className="text-xs font-bold text-sky-900">
                    {selectedReq.date_received
                      ? new Date(selectedReq.date_received).toLocaleDateString("th-TH")
                      : "ยังไม่รับ"}
                  </div>
                </div>
                <div className="bg-emerald-50/70 p-3.5 border border-emerald-100 rounded-2xl">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 mb-1">
                    <CheckCircle2 className="w-3 h-3" /> กำหนดเสร็จ
                  </div>
                  <div className="text-xs font-bold text-emerald-900">
                    {selectedReq.due_date
                      ? new Date(selectedReq.due_date).toLocaleDateString("th-TH")
                      : "-"}
                  </div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
                <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5 mb-2.5">
                  <ClipboardList className="w-4 h-4 text-emerald-600" /> เงื่อนไข / คำอธิบายเพิ่มเติม
                </div>
                <div className="text-sm text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 leading-relaxed whitespace-pre-wrap">
                  {selectedReq.condition || "ไม่ได้ระบุรายละเอียด"}
                </div>

                {isSafeHttpUrl(selectedReq.file_url) && (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <a
                      href={selectedReq.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl font-bold text-xs hover:bg-emerald-100 transition-all"
                    >
                      <Download className="w-4 h-4" />
                      ดาวน์โหลด / เปิดดูไฟล์แนบ
                    </a>
                  </div>
                )}
              </div>

              {selectedReq.admin_note && (
                <div className="bg-amber-50 p-5 rounded-2xl border border-amber-200">
                  <div className="text-xs font-bold text-amber-700 flex items-center gap-1.5 mb-2">
                    <Info className="w-4 h-4" /> หมายเหตุจากแอดมิน
                  </div>
                  <div className="text-sm text-amber-900 whitespace-pre-wrap">
                    {selectedReq.admin_note}
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
                <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-xs mb-3">
                  <UserCircle2 className="w-4 h-4" /> ข้อมูลผู้ติดต่อ
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-400 block">ชื่อ-สกุล</span>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5 mt-0.5">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {selectedReq.requester_name || "-"}
                    </div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-400 block">หน่วยงาน</span>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5 mt-0.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {selectedReq.department || "-"}
                    </div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-400 block">เบอร์โทรศัพท์</span>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5 mt-0.5">
                      <PhoneCall className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {selectedReq.phone || "-"}
                    </div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-400 block">อีเมล</span>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5 mt-0.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{selectedReq.email || "-"}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-7 py-4 border-t border-slate-100 flex gap-3 bg-white shrink-0">
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold text-xs hover:bg-slate-200 transition-colors"
              >
                ปิด
              </button>
              <button
                type="button"
                onClick={() => openEditModal(selectedReq)}
                className="flex-1 py-3 bg-amber-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-amber-600 transition-colors shadow-sm"
              >
                <Pencil className="w-4 h-4" /> แก้ไข / อัปเดตงาน
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- Edit Modal --- */}
      {isEditModalOpen && selectedReq && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-fade-up border border-slate-100 max-h-[92vh] flex flex-col">
            <div className="px-5 sm:px-7 py-4 bg-amber-50 border-b border-amber-100 flex justify-between items-center shrink-0">
              <h3 className="text-base sm:text-lg font-extrabold text-amber-900 flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
                  <Pencil className="w-4 h-4" />
                </div>
                อัปเดตสถานะงาน
              </h3>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 hover:bg-amber-100 rounded-full text-amber-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">สถานะการดำเนินงาน</label>
                <select
                  value={editFormData.status}
                  onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-base sm:text-sm font-bold text-slate-800 outline-none focus:border-amber-500"
                >
                  <option value="รอดำเนินการ">รอดำเนินการ</option>
                  <option value="รับเรื่อง">รับเรื่อง</option>
                  <option value="กำลังดำเนินการ">กำลังดำเนินการ</option>
                  <option value="ขอข้อมูลเพิ่ม">ขอข้อมูลเพิ่ม</option>
                  <option value="ดำเนินการเรียบร้อย">ดำเนินการเรียบร้อย</option>
                  <option value="ยกเลิก">ยกเลิก</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">
                  ผู้รับผิดชอบ (เจ้าหน้าที่ IT)
                </label>
                <select
                  value={editFormData.assigned_to}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, assigned_to: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-base sm:text-sm font-bold text-slate-800 outline-none focus:border-amber-500"
                >
                  <option value="">-- ยังไม่มอบหมาย --</option>
                  {STAFF_LIST.map((staff) => (
                    <option key={staff} value={staff}>
                      {staff}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">
                  หมายเหตุ / คิวงาน (Admin Note)
                </label>
                <textarea
                  value={editFormData.admin_note}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, admin_note: e.target.value })
                  }
                  rows={3}
                  maxLength={3000}
                  placeholder="ระบุสิ่งที่ต้องการให้ผู้ใช้ทราบ..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-base sm:text-sm font-medium text-slate-800 outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="py-3 bg-slate-100 text-slate-700 rounded-xl font-bold text-xs hover:bg-slate-200"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={handleUpdateSubmit}
                  disabled={!!updatingId}
                  className="py-3 bg-emerald-600 text-white rounded-xl font-bold text-xs shadow-md hover:bg-emerald-700 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {updatingId ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "บันทึกการเปลี่ยนแปลง"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
