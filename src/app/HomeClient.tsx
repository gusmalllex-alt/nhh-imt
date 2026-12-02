"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FileUp,
  Send,
  CheckCircle2,
  Phone,
  AlertCircle,
  Activity,
  HeartPulse,
  Loader2,
  ShieldCheck,
  ArrowRight,
  FileCheck2,
  X,
} from "lucide-react";
import { submitRequestAction } from "./actions/submitRequest";
import logo from "../../public/nhh.png";

const DATA_TYPES = [
  { id: "ตัวชี้วัด", label: "ตัวชี้วัด (KPIs)", emoji: "📊", desc: "สถิติและตัวชี้วัดเปรียบเทียบ" },
  { id: "รายงาน", label: "รายงาน (Reports)", emoji: "📋", desc: "ตารางข้อมูลดิบหรือสรุปผล" },
  { id: "แดชบอร์ด", label: "แดชบอร์ด (Dashboard)", emoji: "🖥️", desc: "กราฟสรุปภาพรวมผู้บริหาร" },
  { id: "แบบประเมิน", label: "แบบประเมิน (Survey)", emoji: "📝", desc: "แบบสำรวจและประเมินผล" },
];

const URGENCIES = [
  {
    id: "60",
    label: "ปกติ",
    time: "ภายใน 60 วัน",
    emoji: "✅",
    activeClass: "bg-emerald-50 border-emerald-500 text-emerald-800 ring-4 ring-emerald-500/10",
  },
  {
    id: "30",
    label: "ด่วน",
    time: "ภายใน 30 วัน",
    emoji: "⚠️",
    activeClass: "bg-amber-50 border-amber-500 text-amber-800 ring-4 ring-amber-500/10",
  },
  {
    id: "14",
    label: "ด่วนมาก",
    time: "ภายใน 14 วัน",
    emoji: "🚨",
    activeClass: "bg-rose-50 border-rose-500 text-rose-800 ring-4 ring-rose-500/10",
  },
];

const FREQUENCIES = [
  { id: "one-time", label: "ครั้งเดียว", emoji: "🎯", desc: "One-time" },
  { id: "day", label: "รายวัน", emoji: "☀️", desc: "Daily" },
  { id: "week", label: "รายสัปดาห์", emoji: "📅", desc: "Weekly" },
  { id: "month", label: "รายเดือน", emoji: "🗓️", desc: "Monthly" },
  { id: "quarter", label: "รายไตรมาส", emoji: "📦", desc: "Quarterly" },
  { id: "year", label: "รายปี", emoji: "🎉", desc: "Annually" },
];

const DEPARTMENTS = [
  "งานธุรการ", "งาน CKD", "งาน LAB", "องค์กรแพทย์", "งานกายภาพบำบัด", "งานการพยาบาล",
  "งานการพยาบาลป่วยผ่าตัดและวิสัญญีพยาบาล", "งานการพยาบาลผู้คลอด", "งานการพยาบาลผู้ป่วยนอก",
  "งานการพยาบาลผู้ป่วยหนัก", "งานการพยาบาลผู้ป่วยอุบัติเหตุฉุกเฉินและนิติเวช",
  "งานการพยาบาลผู้ป่วยใน (ชาย)", "งานการพยาบาลผู้ป่วยใน (พิเศษ)",
  "งานการพยาบาลผู้ป่วยใน (หญิง)", "งานการพยาบาลผู้ป่วยใน (เด็ก)",
  "งานการเงินและบัญชี", "งานคลินิกพิเศษ", "งานคลีนิกสีขาว", "งานคุณภาพ QIC",
  "งานซ่อมบำรุง", "งานทรัพยากรบุคคล", "งานทันตกรรม", "งานบริหารทั่วไป", "งานปฐมภูมิ",
  "งานประกันสุขภาพ", "งานประชาสัมพันธ์", "งานพยาบาลหน่วยควบคุมการติดเชื้อและงานจ่ายกลาง",
  "งานพัสดุ", "งานยานพาหนะ", "งานยาเสพติด", "งานรักษาความปลอดภัย", "งานรังสีวิทยา",
  "งานวิสัญญีพยาบาล", "งานสุขภาพจิต", "งานสุขาภิบาล", "งานสูติ-นรีเวช",
  "งานเทคโนโลยีสารสนเทศและพัฒนาระบบสุขภาพดิจิทัล", "งานเภสัชกรรมผู้ป่วยนอก",
  "งานเภสัชกรรมผู้ป่วยใน", "งานเวชระเบียนและข้อมูลทางการแพทย์", "งานแผนงานและประเมินผล",
  "งานแพทย์แผนไทย", "งานโภชนศาสตร์", "งานโสตทัศนศึกษา",
];

export default function HomeClient() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedType, setSelectedType] = useState<string>("");
  const [selectedUrgency, setSelectedUrgency] = useState<string>("");
  const [selectedFrequency, setSelectedFrequency] = useState<string>("");
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedType || !selectedUrgency || !selectedFrequency) {
      setFormError("กรุณาเลือกประเภทข้อมูล ระดับความเร่งด่วน และรอบการใช้ข้อมูลให้ครบถ้วน");
      window.scrollTo({ top: 180, behavior: "smooth" });
      return;
    }

    const form = e.currentTarget;
    setIsSubmitting(true);

    try {
      const formData = new FormData(form);
      const result = await submitRequestAction(formData);

      setIsSubmitting(false);

      if (result.success) {
        setIsSuccess(true);
        form.reset();
        setSelectedType("");
        setSelectedUrgency("");
        setSelectedFrequency("");
        setSelectedFileName(null);
      } else {
        setFormError(result.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูล");
        window.scrollTo({ top: 180, behavior: "smooth" });
      }
    } catch (err: unknown) {
      setIsSubmitting(false);
      const message = err instanceof Error ? err.message : "Unknown error";
      setFormError("เกิดข้อผิดพลาดในการเชื่อมต่อระบบ: " + message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 bg-dot-slate font-sans text-slate-900 selection:bg-emerald-200">
      {/* Top Hero Header */}
      <header className="relative bg-gradient-to-br from-[#003820] via-[#004d30] to-[#0f172a] pt-6 pb-24 md:pt-10 md:pb-28 px-4 overflow-hidden shadow-xl">
        <div className="absolute inset-0 bg-grid-pattern pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-emerald-500/20 rounded-full blur-[90px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-teal-500/10 rounded-full blur-[70px] pointer-events-none" />

        {/* Top Bar */}
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3 mb-8 relative z-20">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-[11px] font-bold text-emerald-100">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>NHH IMT Hub</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/status"
              className="inline-flex items-center gap-2 px-4 py-2 bg-white/15 hover:bg-white/25 backdrop-blur-xl border border-white/20 rounded-xl text-white transition-all font-bold text-xs shadow-lg active:scale-95"
            >
              <Activity className="w-4 h-4 text-emerald-300" />
              <span>ติดตามสถานะ</span>
            </Link>
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 bg-black/20 hover:bg-black/35 border border-white/15 rounded-xl text-emerald-100 hover:text-white transition-all font-bold text-xs active:scale-95"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>เจ้าหน้าที่</span>
            </Link>
          </div>
        </div>

        {/* Center Title */}
        <div className="max-w-3xl mx-auto text-center relative z-10">
          <div className="mb-5 inline-block animate-float">
            <div className="w-20 h-20 md:w-24 md:h-24 bg-white/10 backdrop-blur-md rounded-3xl flex items-center justify-center p-3.5 border border-white/20 shadow-2xl mx-auto">
              <Image
                src={logo}
                alt="โลโก้โรงพยาบาลหนองหาน"
                width={80}
                height={80}
                className="object-contain w-14 h-14 md:w-16 md:h-16 drop-shadow-xl"
                priority
              />
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white mb-2.5 tracking-tight leading-snug">
            แบบสำรวจความต้องการระบบสารสนเทศ
          </h1>
          <p className="text-emerald-100/85 text-xs sm:text-sm font-medium max-w-xl mx-auto leading-relaxed">
            กลุ่มงานสุขภาพดิจิทัล โรงพยาบาลหนองหาน · จังหวัดอุดรธานี
          </p>
        </div>
      </header>

      {/* Main Form */}
      <main className="max-w-4xl mx-auto px-4 -mt-14 pb-16 relative z-20">
        {formError && (
          <div className="mb-6 bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start justify-between gap-3 shadow-md animate-shake">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-rose-900">กรุณาตรวจสอบข้อมูล</p>
                <p className="text-xs font-medium text-rose-700 mt-0.5">{formError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFormError(null)}
              className="p-1 text-rose-400 hover:text-rose-700 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 md:space-y-8">
          {/* Section 1: Data Details */}
          <section className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 p-5 sm:p-8 md:p-10 border border-slate-100 relative overflow-hidden">
            <div className="flex items-center gap-3.5 mb-7 pb-5 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-base shadow-md shadow-emerald-600/20 shrink-0">
                1
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">
                  ข้อมูลที่ต้องการ
                </h2>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                  Data Specification & Details
                </p>
              </div>
            </div>

            <div className="space-y-7">
              {/* Category Selection */}
              <div className="space-y-2.5">
                <label className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  📑 ประเภทข้อมูลที่ต้องการ <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                  {DATA_TYPES.map((type) => {
                    const active = selectedType === type.id;
                    return (
                      <label
                        key={type.id}
                        className={`relative flex flex-col items-center text-center p-3.5 sm:p-4 cursor-pointer rounded-2xl border-2 transition-all duration-200 active:scale-[0.98] ${
                          active
                            ? "bg-emerald-50/90 border-emerald-500 shadow-sm ring-4 ring-emerald-500/10"
                            : "bg-slate-50 border-slate-200/70 hover:bg-slate-100/80"
                        }`}
                      >
                        <input
                          type="radio"
                          name="type"
                          value={type.id}
                          checked={active}
                          required
                          className="sr-only"
                          onChange={(e) => setSelectedType(e.target.value)}
                        />
                        <span className="text-2xl sm:text-3xl mb-1.5">{type.emoji}</span>
                        <span
                          className={`text-xs sm:text-sm font-extrabold ${
                            active ? "text-emerald-800" : "text-slate-800"
                          }`}
                        >
                          {type.label}
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium mt-1 leading-tight hidden sm:block">
                          {type.desc}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Title & Condition */}
              <div className="grid grid-cols-1 gap-5">
                <div className="space-y-1.5">
                  <label htmlFor="title" className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    📝 ชื่อเรื่อง / ชื่อรายงาน <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="title"
                    type="text"
                    name="title"
                    required
                    maxLength={250}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none font-medium text-base sm:text-sm focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-900 placeholder:text-slate-400"
                    placeholder="เช่น รายงานสถิติผู้ป่วยนอกรายเดือน, ตัวชี้วัด ER..."
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="condition" className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    🏗️ เงื่อนไข / สูตรคำนวณ / รายละเอียด <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="condition"
                    name="condition"
                    rows={4}
                    required
                    maxLength={3000}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none font-medium text-base sm:text-sm focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-900 placeholder:text-slate-400 resize-y"
                    placeholder="อธิบายขอบเขตข้อมูล ช่วงวันที่ รหัสโรค (ICD-10) หรือคอลัมน์ที่ต้องการ..."
                  />
                </div>
              </div>

              {/* Urgency & Frequency */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div className="space-y-2.5">
                  <label className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    ⚡ ระดับความเร่งด่วน <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex flex-col gap-2">
                    {URGENCIES.map((u) => {
                      const active = selectedUrgency === u.id;
                      return (
                        <label
                          key={u.id}
                          className={`flex items-center justify-between p-3.5 cursor-pointer rounded-xl border-2 transition-all active:scale-[0.99] ${
                            active
                              ? u.activeClass
                              : "bg-slate-50 border-slate-200/70 hover:bg-slate-100/80"
                          }`}
                        >
                          <input
                            type="radio"
                            name="urgency"
                            value={u.id}
                            checked={active}
                            required
                            className="sr-only"
                            onChange={(e) => setSelectedUrgency(e.target.value)}
                          />
                          <div className="flex items-center gap-3">
                            <span className="text-xl">{u.emoji}</span>
                            <div className="flex flex-col leading-tight">
                              <span className="text-sm font-extrabold text-slate-900">{u.label}</span>
                              <span className="text-xs font-medium text-slate-500 mt-0.5">{u.time}</span>
                            </div>
                          </div>
                          <div
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                              active ? "border-current bg-white" : "border-slate-300"
                            }`}
                          >
                            {active && <div className="w-2.5 h-2.5 rounded-full bg-current" />}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    📅 รอบการใช้ข้อมูล <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {FREQUENCIES.map((f) => {
                      const active = selectedFrequency === f.id;
                      return (
                        <label
                          key={f.id}
                          className={`flex flex-col items-center justify-center p-3 cursor-pointer rounded-xl border-2 transition-all active:scale-[0.98] ${
                            active
                              ? "bg-emerald-50 border-emerald-500 ring-4 ring-emerald-500/10"
                              : "bg-slate-50 border-slate-200/70 hover:bg-slate-100/80"
                          }`}
                        >
                          <input
                            type="radio"
                            name="frequency"
                            value={f.id}
                            checked={active}
                            required
                            className="sr-only"
                            onChange={(e) => setSelectedFrequency(e.target.value)}
                          />
                          <span className="text-lg mb-1">{f.emoji}</span>
                          <span
                            className={`text-xs sm:text-sm font-extrabold ${
                              active ? "text-emerald-800" : "text-slate-800"
                            }`}
                          >
                            {f.label}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mt-0.5">
                            {f.desc}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* File Attachment */}
              <div className="space-y-2 pt-2">
                <label className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  📎 แนบไฟล์ตัวอย่าง / แบบฟอร์ม (ถ้ามี)
                </label>
                <label className="flex flex-col items-center justify-center p-6 sm:p-8 border-2 border-dashed border-slate-300 rounded-2xl bg-slate-50/70 hover:bg-emerald-50/60 hover:border-emerald-400 transition-all cursor-pointer group">
                  <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-sm border border-slate-100 group-hover:scale-105 transition-transform mb-2.5">
                    {selectedFileName ? (
                      <FileCheck2 className="w-6 h-6 text-emerald-600" />
                    ) : (
                      <FileUp className="w-6 h-6 text-emerald-600" />
                    )}
                  </div>
                  <span className="text-sm font-bold text-slate-700 text-center break-all px-2">
                    {selectedFileName ? selectedFileName : "แตะเพื่อเลือกไฟล์แนบ"}
                  </span>
                  <span className="text-xs font-medium text-slate-400 mt-1 text-center">
                    {selectedFileName
                      ? "แตะอีกครั้งเพื่อเปลี่ยนไฟล์"
                      : "รองรับ PDF, Word, Excel, CSV, PNG, JPG (สูงสุด 5MB)"}
                  </span>
                  <input
                    type="file"
                    name="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        if (file.size > 5 * 1024 * 1024) {
                          setFormError("ขนาดไฟล์ใหญ่เกินไป ห้ามเกิน 5MB ครับ");
                          e.target.value = "";
                          setSelectedFileName(null);
                        } else {
                          setFormError(null);
                          setSelectedFileName(file.name);
                        }
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Section 2: Contact Info */}
          <section className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 p-5 sm:p-8 md:p-10 border border-slate-100 relative overflow-hidden">
            <div className="flex items-center gap-3.5 mb-7 pb-5 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-black text-base shadow-md shadow-teal-600/20 shrink-0">
                2
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">
                  ข้อมูลผู้แจ้ง
                </h2>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                  Requester & Contact Information
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              <div className="space-y-1.5">
                <label htmlFor="requesterName" className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  👤 ชื่อ-นามสกุล <span className="text-rose-500">*</span>
                </label>
                <input
                  id="requesterName"
                  type="text"
                  name="requesterName"
                  required
                  maxLength={150}
                  autoComplete="name"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none font-medium text-base sm:text-sm focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-900 placeholder:text-slate-400"
                  placeholder="ระบุชื่อ-นามสกุล..."
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="phone" className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  📞 เบอร์โทรศัพท์ / เบอร์ภายใน <span className="text-rose-500">*</span>
                </label>
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  required
                  maxLength={30}
                  autoComplete="tel"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none font-medium text-base sm:text-sm focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-900 placeholder:text-slate-400"
                  placeholder="08X-XXX-XXXX หรือเบอร์ภายใน"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="lineId" className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  💬 Line ID <span className="text-xs font-medium text-slate-400">(ถ้ามี)</span>
                </label>
                <input
                  id="lineId"
                  type="text"
                  name="lineId"
                  maxLength={100}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none font-medium text-base sm:text-sm focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-900 placeholder:text-slate-400"
                  placeholder="ระบุ Line ID..."
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="email" className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  📧 อีเมล (สำหรับแจ้งเตือนสถานะ) <span className="text-rose-500">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none font-medium text-base sm:text-sm focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-900 placeholder:text-slate-400"
                  placeholder="example@nonghan.go.th"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label htmlFor="department" className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  🏢 แผนก / หน่วยงาน <span className="text-rose-500">*</span>
                </label>
                <select
                  id="department"
                  name="department"
                  required
                  defaultValue=""
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none font-medium text-base sm:text-sm cursor-pointer focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-900"
                >
                  <option value="" disabled>
                    -- คลิกเลือกแผนก / หน่วยงาน --
                  </option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Submit Area */}
          <div className="flex flex-col items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full sm:max-w-md relative overflow-hidden flex items-center justify-center gap-3 py-4 px-6 rounded-2xl font-extrabold text-base sm:text-lg text-white transition-all shadow-xl active:scale-[0.98] ${
                isSubmitting
                  ? "bg-slate-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-[#003820] via-[#004d30] to-emerald-700 hover:shadow-emerald-900/30 hover:-translate-y-0.5"
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>กำลังส่งคำขอ...</span>
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  <span>ยืนยันการส่งข้อมูล</span>
                </>
              )}
            </button>
            <p className="text-xs font-medium text-slate-500 text-center">
              ข้อมูลของท่านจะถูกส่งไปยังกลุ่มงานสุขภาพดิจิทัลโดยตรง
            </p>
          </div>
        </form>
      </main>

      {/* Success Modal */}
      {isSuccess && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-w-md w-full p-6 sm:p-8 text-center border border-emerald-100 animate-fade-up">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-9 h-9 text-emerald-600" />
            </div>

            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-2">
              ส่งคำขอสำเร็จ!
            </h3>
            <p className="text-sm font-medium text-slate-600 mb-6 leading-relaxed">
              ระบบได้รับคำขอของท่านเรียบร้อยแล้ว เจ้าหน้าที่จะตรวจสอบและดำเนินการแจ้งผลกลับโดยเร็วที่สุด
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <Link
                href="/status"
                className="flex-1 py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
              >
                <span>ติดตามสถานะ</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setIsSuccess(false)}
                className="flex-1 py-3.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-sm transition-all"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-[#003820] pt-10 pb-8 px-4 mt-8 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern pointer-events-none opacity-60" />

        <div className="relative z-10 space-y-4 max-w-3xl mx-auto">
          <div className="inline-flex p-2 bg-white/10 rounded-2xl border border-white/15 backdrop-blur-sm">
            <Image
              src={logo}
              alt="NHH Logo Footer"
              width={40}
              height={40}
              className="object-contain"
            />
          </div>

          <div className="text-white">
            <h3 className="text-base font-extrabold">กลุ่มงานสุขภาพดิจิทัล</h3>
            <p className="text-emerald-300 font-semibold text-xs mt-0.5">
              โรงพยาบาลหนองหาน · Nonghan Hospital
            </p>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-2 sm:gap-6 text-emerald-100/80 font-medium text-xs">
            <span className="flex items-center justify-center gap-1.5">
              <Phone className="w-3.5 h-3.5" /> 042-261135-6 ต่อ 235 หรือ 469
            </span>
            <span className="flex items-center justify-center gap-1.5">
              <HeartPulse className="w-3.5 h-3.5" /> Digital Health Service
            </span>
          </div>

          <div className="pt-4 border-t border-white/10 text-emerald-100/40 text-[10px] font-bold uppercase tracking-widest">
            © 2026 NONGHAN HOSPITAL · IMT SERVICE HUB
          </div>
        </div>
      </footer>
    </div>
  );
}
