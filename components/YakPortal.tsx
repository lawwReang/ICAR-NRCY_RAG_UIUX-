"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  BookOpen, UploadCloud, Send, MessageSquare, ShieldCheck, Layers,
  Search, FileText, Plus, X, ChevronDown, ChevronUp, RefreshCw,
  HeartPulse, ThermometerSun, CheckCircle, Mountain, Menu,
  Settings, User, Trash2, Edit2, BookMarked, Compass, Mic, Paperclip,
  AlertTriangle,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { YakAiLogo } from "./YakAiLogo";
import { sendChatMessage, fetchDocuments, uploadDocument } from "@/lib/data";
import type { DocType, Message, Note } from "@/lib/data";

type TabType = "chat" | "knowledge" | "guide" | "papers" | "notes" | "settings";

const CATEGORIES = ["All Categories", "Veterinary Medicine", "Nutrition & Feed", "Himalayan Ecosystem"];
const GLASS = "bg-white/[0.78] backdrop-blur-[18px] border border-white/35 shadow-[0_20px_60px_rgba(0,0,0,0.08)] rounded-[24px]";

// ── Reusable animation variants ─────────────────────────────────────────────
const fadeUp = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };
const fadeDown = { hidden: { opacity: 0, y: -10 }, show: { opacity: 1, y: 0 } };

// Page stagger container
const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

// Card hover — lift + scale
const cardHover = {
  rest: { y: 0, scale: 1, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" },
  hover: { y: -3, scale: 1.02, boxShadow: "0 8px 24px rgba(0,0,0,0.12)", transition: { duration: 0.18, ease: "easeOut" } },
};

export default function YakPortal() {
  const shouldReduce = useReducedMotion();

  // ── Navigation ──────────────────────────────────────────────────────────
  const [currentTab, setCurrentTab] = useState<TabType>("chat");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // ── Chat ─────────────────────────────────────────────────────────────────
  const [messages, setMessages] = useState<Message[]>([
    { id: "welcome", role: "assistant", content: "Hello! I'm your Yak AI Assistant.\n\nAsk me anything about Himalayan yaks — their care, health, breeding, and more.\n\nHow can I help you today?", sources: [] },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [inputFocused, setInputFocused] = useState(false);

  // ── Knowledge base ────────────────────────────────────────────────────────
  const [documents, setDocuments] = useState<DocType[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState<string | null>(null);
  const [docSearch, setDocSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);

  // ── Upload ────────────────────────────────────────────────────────────────
  const [uploadForm, setUploadForm] = useState({
    title: "", authors: "", publication: "",
    year: String(new Date().getFullYear()),
    category: "Veterinary Medicine", abstract: "", content: "",
  });
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Notes ─────────────────────────────────────────────────────────────────
  const [notes, setNotes] = useState<Note[]>([]);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  // ═══════════════════════════════════════════════════════════════════════════
  // Effects
  // ═══════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    try {
      const saved = localStorage.getItem("yak_notes");
      if (saved) setNotes(JSON.parse(saved));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    localStorage.setItem("yak_notes", JSON.stringify(notes));
  }, [notes]);

  // Smooth auto-scroll on new message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatLoading]);

  useEffect(() => {
    if (currentTab === "knowledge") loadDocuments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTab, docSearch, selectedCategory]);

  // ═══════════════════════════════════════════════════════════════════════════
  // API handlers
  // ═══════════════════════════════════════════════════════════════════════════
  const loadDocuments = useCallback(async () => {
    setDocsLoading(true); setDocsError(null);
    try {
      const docs = await fetchDocuments(docSearch, selectedCategory);
      setDocuments(docs);
    } catch (err) {
      setDocsError(err instanceof Error ? err.message : "Failed to load documents.");
    } finally { setDocsLoading(false); }
  }, [docSearch, selectedCategory]);

  const handleSendChat = async (e?: React.FormEvent, preset?: string) => {
    if (e) e.preventDefault();
    const query = (preset ?? chatInput).trim();
    if (!query || chatLoading) return;
    const userMsg: Message = { id: `u-${Date.now()}`, role: "user", content: query };
    setMessages((prev) => [...prev, userMsg]);
    setChatInput(""); setChatLoading(true); setChatError(null);
    try {
      const data = await sendChatMessage(query, messages);
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: "assistant", content: data.content, sources: data.sources }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setChatError(msg);
      setMessages((prev) => [...prev, { id: `err-${Date.now()}`, role: "assistant", content: `⚠️ Could not reach the backend: ${msg}`, sources: [] }]);
    } finally { setChatLoading(false); }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadForm.title.trim() || !uploadForm.content.trim()) return;
    setUploadLoading(true); setUploadError(null); setUploadSuccess(null);
    try {
      const fd = new FormData();
      Object.entries(uploadForm).forEach(([k, v]) => fd.append(k, v));
      await uploadDocument(fd);
      setUploadSuccess("Document uploaded and indexed successfully!");
      setUploadForm({ title: "", authors: "", publication: "", year: String(new Date().getFullYear()), category: "Veterinary Medicine", abstract: "", content: "" });
      setTimeout(() => { setUploadSuccess(null); setCurrentTab("knowledge"); }, 1500);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally { setUploadLoading(false); }
  };

  const parseFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      if (!text) return;
      const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
      const title = lines[0]?.length < 100 ? lines[0].replace(/^#+\s*/, "") : file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
      setUploadForm((p) => ({ ...p, title, content: text, abstract: lines.slice(1, 4).join(" ").slice(0, 180) + "..." }));
    };
    reader.readAsText(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setDragActive(false);
    if (e.dataTransfer.files?.[0]) parseFile(e.dataTransfer.files[0]);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    if (editingNoteId) {
      setNotes((p) => p.map((n) => n.id === editingNoteId ? { ...n, title: noteTitle, content: noteContent } : n));
      setEditingNoteId(null);
    } else {
      setNotes((p) => [{ id: `n-${Date.now()}`, title: noteTitle, content: noteContent, date: new Date().toISOString().split("T")[0] }, ...p]);
    }
    setNoteTitle(""); setNoteContent("");
  };

  const sampleQueries = [
    { label: "Winter Feed Practices", icon: <Layers className="w-4 h-4 text-emerald-600" />, query: "What are the best practices for yak feeding during winter season?" },
    { label: "FMD Field Treatment", icon: <HeartPulse className="w-4 h-4 text-emerald-600" />, query: "What is the recommended field treatment for FMD hoof lesions in adult yaks?" },
    { label: "Breed Differences", icon: <BookMarked className="w-4 h-4 text-emerald-600" />, query: "What are the physiological differences between registered Arunachali yaks and other breeds?" },
    { label: "High Altitude Adaptation", icon: <Mountain className="w-4 h-4 text-emerald-600" />, query: "Explain how the yak cardiovascular system adapts to severe oxygen depletion at 4,500m elevation." },
  ];

  const navItems: { tab: TabType; label: string; icon: React.ReactNode }[] = [
    { tab: "chat",      label: "Chat",            icon: <MessageSquare className="w-4 h-4" /> },
    { tab: "knowledge", label: "Knowledge Base",  icon: <BookOpen className="w-4 h-4" /> },
    { tab: "guide",     label: "Yak Guide",       icon: <Compass className="w-4 h-4" /> },
    { tab: "papers",    label: "Research Papers", icon: <UploadCloud className="w-4 h-4" /> },
    { tab: "notes",     label: "Field Notes",     icon: <FileText className="w-4 h-4" /> },
    { tab: "settings",  label: "Settings",        icon: <Settings className="w-4 h-4" /> },
  ];

  const noAnim = shouldReduce;

  // ═══════════════════════════════════════════════════════════════════════════
  // Render
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div className="h-screen w-screen text-[#1e2d24] flex font-sans overflow-hidden relative bg-[#f1f5f2]">

      {/* Background */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <motion.div className="absolute inset-[-40px]"
          style={{ backgroundImage: "url('/images/himalayan_bg.jpg')", backgroundSize: "cover", backgroundPosition: "center" }}
          animate={noAnim ? {} : { scale: [1.02, 1.05, 1.02], x: [0, 8, -4, 0], y: [0, -4, 4, 0] }}
          transition={{ duration: 35, repeat: Infinity, ease: "easeInOut" }} />
        <motion.div className="absolute top-[15%] left-[-30%] w-[160%] h-[35%] bg-gradient-to-r from-transparent via-white/10 to-transparent blur-3xl"
          animate={noAnim ? {} : { x: ["0%", "15%", "0%"] }}
          transition={{ duration: 50, repeat: Infinity, ease: "easeInOut" }} />
      </div>

      {/* ── SIDEBAR — staggered fade-in on mount ────────────────────────── */}
      <motion.aside
        className={`${sidebarOpen ? "w-64 md:w-72 shrink-0 opacity-100 m-4 mr-2" : "w-0 overflow-hidden opacity-0 pointer-events-none"} ${GLASS} flex flex-col h-[calc(100vh-32px)] transition-all duration-300 z-30 relative`}
        variants={noAnim ? {} : fadeUp}
        initial="hidden" animate="show"
        transition={{ duration: 0.4, ease: "easeOut" }}
      >
        <div className="p-3.5 pb-3 border-b border-white/20">
          <div className="flex items-center gap-2 mb-2.5">
            <YakAiLogo size={48} className="shrink-0 -ml-1" />
            <div className="leading-tight">
              <div className="text-[9px] font-black tracking-wider text-[#3F7D58] uppercase">ICAR</div>
              <div className="text-[10px] font-bold text-[#3F7D58] whitespace-nowrap">NRC on Yak</div>
              <div className="text-[7.5px] text-[#5D9C72] font-semibold whitespace-nowrap">Dirang – Arunachal Pradesh</div>
            </div>
          </div>
          <h1 className="text-lg font-extrabold tracking-tight text-[#3F7D58] leading-none flex items-center gap-1.5 pl-0.5">
            Yak AI <span className="text-xl">🌿</span>
          </h1>
          <p className="text-[8px] text-[#5D9C72] font-mono tracking-widest uppercase mt-0.5 pl-0.5">Assistant Platform</p>
        </div>

        {/* Nav items — animated left accent + icon scale */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1">
          {navItems.map(({ tab, label, icon }) => (
            <motion.button key={tab} onClick={() => setCurrentTab(tab)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors duration-150 relative overflow-hidden ${currentTab === tab ? "bg-[#3F7D58] text-white shadow-sm font-semibold" : "text-stone-700 hover:bg-stone-100/50 hover:text-[#3F7D58]"}`}
              whileHover={noAnim ? {} : { x: 3 }}
              whileTap={noAnim ? {} : { scale: 0.97 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
            >
              {/* Animated left accent bar for active */}
              {currentTab === tab && (
                <motion.span layoutId="navAccent"
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-white/70 rounded-r-full"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <motion.span whileHover={noAnim ? {} : { scale: 1.12 }} transition={{ duration: 0.15 }}>
                {icon}
              </motion.span>
              <span>{label}</span>
            </motion.button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/20 bg-white/20 rounded-b-[24px] flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#3F7D58]/10 border border-[#3F7D58]/20 flex items-center justify-center shrink-0">
            <User className="w-4 h-4 text-[#3F7D58]" />
          </div>
          <h4 className="text-xs font-bold text-stone-800">Anonymous User</h4>
        </div>
      </motion.aside>

      {/* ── MAIN ────────────────────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative bg-transparent">

        {/* Header for non-chat tabs */}
        <AnimatePresence mode="wait">
          {currentTab !== "chat" && (
            <motion.header key="header"
              className={`h-16 px-6 m-4 mb-2 flex items-center gap-4 z-10 shrink-0 ${GLASS}`}
              variants={noAnim ? {} : fadeDown}
              initial="hidden" animate="show" exit="hidden"
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              <motion.button onClick={() => setSidebarOpen((p) => !p)}
                className="p-2.5 rounded-xl bg-white/75 border border-white/35 hover:bg-white/90 text-[#3F7D58] shadow-sm cursor-pointer"
                whileHover={noAnim ? {} : { scale: 1.05 }} whileTap={noAnim ? {} : { scale: 0.95 }}
              >
                <Menu className="w-4 h-4" />
              </motion.button>
              <div className="hidden sm:flex items-center gap-2 text-xs font-mono bg-white/60 px-3 py-1.5 rounded-full border border-white/40 text-[#3F7D58]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>ICAR RAG active</span>
              </div>
            </motion.header>
          )}
        </AnimatePresence>

        <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4 z-10 relative scrollbar-thin">
          <div className="max-w-[1580px] mx-auto">

            {/* Chat header — title fades + slides down, subtitle 100ms later */}
            {currentTab === "chat" && (
              <motion.div className="flex items-center gap-4 mb-4 py-2 pl-1"
                variants={noAnim ? {} : staggerContainer} initial="hidden" animate="show">
                <motion.button variants={noAnim ? {} : fadeUp}
                  onClick={() => setSidebarOpen((p) => !p)}
                  className="p-2.5 rounded-xl bg-white/75 border border-white/35 hover:bg-white/90 text-[#3F7D58] shadow-sm cursor-pointer"
                  whileHover={noAnim ? {} : { scale: 1.05 }} whileTap={noAnim ? {} : { scale: 0.95 }}
                >
                  <Menu className="w-4 h-4" />
                </motion.button>
                <div>
                  <motion.h2 variants={noAnim ? {} : fadeDown}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#3F7D58] flex items-center gap-2">
                    Welcome to Yak AI <span className="text-xl">🌿</span>
                  </motion.h2>
                  <motion.p variants={noAnim ? {} : fadeUp}
                    transition={{ duration: 0.35, ease: "easeOut", delay: 0.1 }}
                    className="text-xs text-[#5D9C72] font-semibold mt-0.5">
                    Your Himalayan Yak Knowledge Assistant
                  </motion.p>
                </div>
              </motion.div>
            )}

            {/* ── MAIN CARD — staggered fade-in ───────────────────────────── */}
            <motion.div className={`${GLASS} flex flex-col overflow-hidden`}
              style={{ height: "calc(100vh - 160px)" }}
              variants={noAnim ? {} : fadeUp}
              initial="hidden" animate="show"
              transition={{ duration: 0.4, ease: "easeOut", delay: 0.15 }}
            >

              {/* ══ CHAT TAB ══ */}
              {currentTab === "chat" && (
                <div className="flex-1 flex flex-col overflow-hidden h-full">
                  <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5 scrollbar-thin">
                    <AnimatePresence initial={false}>
                      {messages.map((msg) => (
                        <motion.div key={msg.id}
                          className={`flex gap-4 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                          variants={noAnim ? {} : fadeUp}
                          initial="hidden" animate="show"
                          transition={{ duration: msg.role === "user" ? 0.2 : 0.3, ease: "easeOut" }}
                        >
                          {msg.role === "assistant" && (
                            <div className="w-16 h-16 rounded-full bg-white/80 border border-white/50 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
                              <YakAiLogo size={56} />
                            </div>
                          )}
                          <div className="max-w-[85%] space-y-1.5">
                            <div className={`p-4 rounded-[20px] text-sm leading-relaxed ${msg.role === "user" ? "bg-[#A8D5BA]/40 text-[#1e2d24] border border-[#A8D5BA]/50" : "bg-white/60 backdrop-blur-sm text-stone-700 border border-white/40"}`}>
                              {msg.content.split("\n\n").map((para, i) => (
                                <p key={i} className="mb-2 last:mb-0 text-justify">{para}</p>
                              ))}
                            </div>
                            {msg.role === "assistant" && msg.sources && msg.sources.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pl-1">
                                {msg.sources.map((src) => (
                                  <motion.button key={src.id}
                                    onClick={() => { setDocSearch(src.title); setExpandedDocId(src.id); setCurrentTab("knowledge"); }}
                                    className="text-[10px] font-mono bg-white/60 border border-white/50 text-stone-600 hover:text-[#3F7D58] hover:border-[#3F7D58]/40 px-2 py-0.5 rounded-md transition-all cursor-pointer flex items-center gap-1 shadow-sm"
                                    whileHover={noAnim ? {} : { y: -2, scale: 1.03 }}
                                    whileTap={noAnim ? {} : { scale: 0.96 }}
                                    transition={{ duration: 0.15 }}
                                  >
                                    <FileText className="w-2.5 h-2.5 text-[#3F7D58]" />
                                    <span className="font-bold">[{src.year}]</span> {src.title.substring(0, 24)}...
                                  </motion.button>
                                ))}
                              </div>
                            )}
                          </div>
                          {msg.role === "user" && (
                            <div className="w-9 h-9 rounded-full bg-white/80 border border-white/50 flex items-center justify-center shrink-0 shadow-sm">
                              <User className="w-4 h-4 text-[#3F7D58]" />
                            </div>
                          )}
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    {/* Typing indicator */}
                    <AnimatePresence>
                      {chatLoading && (
                        <motion.div key="typing"
                          className="flex gap-4 justify-start items-center"
                          variants={noAnim ? {} : fadeUp} initial="hidden" animate="show" exit="hidden"
                          transition={{ duration: 0.2 }}
                        >
                          <div className="w-16 h-16 rounded-full bg-white/80 border border-white/50 flex items-center justify-center shrink-0">
                            <YakAiLogo size={56} />
                          </div>
                          <div className="bg-white/60 border border-white/40 rounded-2xl py-3 px-4 flex items-center gap-3 text-xs text-stone-500">
                            <div className="flex space-x-1.5 items-center">
                              {[0, 1, 2].map((i) => (
                                <motion.span key={i}
                                  className="w-2 h-2 bg-[#3F7D58] rounded-full"
                                  animate={noAnim ? {} : { opacity: [0.3, 1, 0.3] }}
                                  transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2, ease: "easeInOut" }}
                                />
                              ))}
                            </div>
                            <span>Yak AI is thinking...</span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <div ref={chatEndRef} />
                  </div>

                  {/* Suggested queries */}
                  {messages.length === 1 && (
                    <div className="px-6 py-4 bg-white/20 border-t border-white/20 shrink-0">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-[#3F7D58] font-mono block mb-2">Suggested Queries:</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {sampleQueries.map((q, idx) => (
                          <motion.button key={idx} onClick={() => handleSendChat(undefined, q.query)}
                            className="bg-white/50 border border-white/40 p-3 rounded-[16px] text-left text-xs flex items-start gap-2.5 cursor-pointer group"
                            initial={noAnim ? {} : { opacity: 0, y: 8 }}
                            animate={noAnim ? {} : { opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 + idx * 0.06, duration: 0.25, ease: "easeOut" }}
                            whileHover={noAnim ? {} : { y: -3, scale: 1.02, boxShadow: "0 8px 24px rgba(0,0,0,0.1)" }}
                            whileTap={noAnim ? {} : { scale: 0.97 }}
                          >
                            <motion.div
                              className="p-1.5 rounded-xl bg-white/70 text-[#3F7D58] mt-0.5"
                              whileHover={noAnim ? {} : { rotate: 5 }}
                              transition={{ duration: 0.18 }}
                            >
                              {q.icon}
                            </motion.div>
                            <div className="min-w-0 flex-1">
                              <span className="font-bold block text-[#1e2d24] truncate">{q.label}</span>
                              <span className="text-stone-500 text-[11px] block truncate">{q.query}</span>
                            </div>
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Input area */}
                  <motion.div className="p-4 border-t border-white/20 bg-white/40 backdrop-blur-sm shrink-0"
                    variants={noAnim ? {} : fadeUp} initial="hidden" animate="show"
                    transition={{ delay: 0.3, duration: 0.35, ease: "easeOut" }}>
                    <AnimatePresence>
                      {chatError && (
                        <motion.div variants={noAnim ? {} : fadeUp} initial="hidden" animate="show" exit="hidden"
                          className="flex items-center gap-2 text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 mb-3">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />{chatError}
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <form onSubmit={handleSendChat}>
                      <motion.div
                        className="bg-white/80 rounded-full p-1.5 pl-5 flex items-center gap-3 shadow-sm"
                        animate={noAnim ? {} : {
                          borderColor: inputFocused ? "#3F7D58" : "rgba(255,255,255,0.5)",
                          boxShadow: inputFocused ? "0 0 0 3px rgba(63,125,88,0.15)" : "0 1px 4px rgba(0,0,0,0.06)",
                        }}
                        transition={{ duration: 0.18 }}
                        style={{ border: "1px solid rgba(255,255,255,0.5)" }}
                      >
                        <input type="text" placeholder="Type your question here..."
                          value={chatInput} onChange={(e) => setChatInput(e.target.value)}
                          onFocus={() => setInputFocused(true)} onBlur={() => setInputFocused(false)}
                          className="flex-1 bg-transparent py-2 text-sm text-[#1e2d24] placeholder-stone-500 focus:outline-none" />
                        <div className="flex items-center gap-1.5 pr-1.5">
                          <motion.button type="button" onClick={() => setCurrentTab("papers")}
                            className="p-2 text-stone-500 hover:text-[#3F7D58] hover:bg-emerald-50/50 rounded-full transition-colors cursor-pointer"
                            whileHover={noAnim ? {} : { scale: 1.1 }} whileTap={noAnim ? {} : { scale: 0.9 }}>
                            <Paperclip className="w-4 h-4" />
                          </motion.button>
                          {/* Send button — hover scale + click ripple */}
                          <motion.button type="submit" disabled={!chatInput.trim() || chatLoading}
                            className="p-2.5 bg-[#3F7D58] hover:bg-[#2e5e41] text-white rounded-full shadow-md transition-colors disabled:opacity-40 cursor-pointer"
                            whileHover={noAnim ? {} : { scale: 1.05, filter: "brightness(1.1)" }}
                            whileTap={noAnim ? {} : { scale: 0.92 }}
                            transition={{ duration: 0.15 }}>
                            <Send className="w-4 h-4" />
                          </motion.button>
                        </div>
                      </motion.div>
                      <div className="flex items-center justify-center gap-1.5 text-[10px] text-stone-500 mt-2.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span>AI responses may not always be accurate. Please verify important information.</span>
                      </div>
                    </form>
                  </motion.div>
                </div>
              )}

              {/* ══ KNOWLEDGE BASE ══ */}
              {currentTab === "knowledge" && (
                <div className="flex-1 flex flex-col overflow-hidden h-full">
                  <div className="p-6 border-b border-white/20 bg-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
                    <div>
                      <h2 className="text-lg font-serif font-bold text-[#3F7D58] flex items-center gap-2"><BookOpen className="w-5 h-5" />ICAR Scientific Library</h2>
                      <p className="text-xs text-stone-500">Peer-reviewed veterinary papers, feed ratios, and altitude guides.</p>
                    </div>
                    <motion.button onClick={() => setCurrentTab("papers")}
                      className="text-xs bg-[#A8D5BA]/30 hover:bg-[#A8D5BA]/50 text-[#3F7D58] border border-white/35 px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
                      whileHover={noAnim ? {} : { scale: 1.03, y: -1 }} whileTap={noAnim ? {} : { scale: 0.97 }}>
                      <Plus className="w-3.5 h-3.5" />Register Paper
                    </motion.button>
                  </div>
                  <div className="p-4 bg-white/30 border-b border-white/20 space-y-3 shrink-0">
                    <div className="relative">
                      <Search className="absolute left-3.5 top-3 h-4 w-4 text-stone-500" />
                      <input type="text" placeholder="Search publications, authors, compounds..."
                        value={docSearch} onChange={(e) => setDocSearch(e.target.value)}
                        className="w-full bg-white/80 pl-10 pr-10 py-2.5 rounded-xl border border-white/40 text-xs focus:outline-none focus:border-[#3F7D58] focus:ring-1 focus:ring-[#3F7D58] transition-all duration-150" />
                      {docSearch && <button onClick={() => setDocSearch("")} className="absolute right-3.5 top-3 text-stone-400 cursor-pointer"><X className="w-4 h-4" /></button>}
                    </div>
                    <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                      {CATEGORIES.map((cat) => (
                        <motion.button key={cat} onClick={() => setSelectedCategory(cat)}
                          className={`text-[10px] px-3 py-1 rounded-full border whitespace-nowrap cursor-pointer transition-colors duration-150 ${selectedCategory === cat ? "bg-[#3F7D58] text-white border-transparent font-medium" : "bg-white/60 text-stone-600 border-white/40 hover:bg-white/80"}`}
                          whileHover={noAnim ? {} : { scale: 1.04 }} whileTap={noAnim ? {} : { scale: 0.96 }}>
                          {cat}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3 scrollbar-thin">
                    {docsLoading ? (
                      <div className="h-64 flex flex-col items-center justify-center gap-2.5">
                        <RefreshCw className="w-6 h-6 text-[#3F7D58] animate-spin" />
                        <span className="text-xs font-mono text-stone-500">Loading library...</span>
                      </div>
                    ) : docsError ? (
                      <div className="flex items-center gap-2 text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
                        <AlertTriangle className="w-4 h-4 shrink-0" />{docsError}
                      </div>
                    ) : documents.length === 0 ? (
                      <div className="py-12 border border-dashed border-white/40 rounded-2xl text-center p-6 bg-white/40">
                        <FileText className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                        <p className="text-xs font-semibold text-stone-600">No documents found.</p>
                      </div>
                    ) : documents.map((doc, i) => {
                      const isOpen = expandedDocId === doc.id;
                      return (
                        <motion.div key={doc.id}
                          className={`border rounded-xl overflow-hidden ${isOpen ? "bg-white/90 border-[#3F7D58] shadow-md" : "bg-white/60 border-white/40 shadow-sm"}`}
                          initial={noAnim ? {} : { opacity: 0, y: 8 }}
                          animate={noAnim ? {} : { opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.04, duration: 0.25 }}
                          whileHover={noAnim ? {} : { y: -2, boxShadow: "0 6px 20px rgba(0,0,0,0.09)" }}
                        >
                          <div onClick={() => setExpandedDocId(isOpen ? null : doc.id)} className="p-4 cursor-pointer flex items-start justify-between gap-4 select-none">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap gap-2 items-center">
                                <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${doc.category === "Veterinary Medicine" ? "bg-rose-50 text-rose-700 border-rose-200" : doc.category === "Nutrition & Feed" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-sky-50 text-sky-700 border-sky-200"}`}>{doc.category}</span>
                                <span className="text-[10px] text-stone-500 font-mono">{doc.publication} ({doc.year})</span>
                              </div>
                              <h3 className="font-serif font-bold text-stone-800 text-sm md:text-base leading-snug">{doc.title}</h3>
                              <p className="text-xs text-stone-500 italic">by {doc.authors}</p>
                            </div>
                            <motion.div animate={noAnim ? {} : { rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                              <ChevronDown className={`w-5 h-5 shrink-0 mt-1 ${isOpen ? "text-[#3F7D58]" : "text-stone-400"}`} />
                            </motion.div>
                          </div>
                          <AnimatePresence>
                            {isOpen && (
                              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }}
                                className="border-t border-white/20 bg-white/30 px-4 pb-4 pt-3 overflow-hidden">
                                <span className="text-[9px] uppercase tracking-widest text-[#3F7D58] font-bold block mb-1">Abstract</span>
                                <p className="text-xs text-stone-600 bg-white/80 p-3 rounded-lg border border-white/30 text-justify">{doc.abstract}</p>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ══ YAK GUIDE ══ */}
              {currentTab === "guide" && (
                <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 scrollbar-thin">
                  <div className="border-b border-white/20 pb-4">
                    <h2 className="text-xl font-serif font-bold text-[#3F7D58] flex items-center gap-2"><Compass className="w-5 h-5" />Himalayan Yak Reference Handbook</h2>
                    <p className="text-xs text-stone-500">Official directives and clinical characteristics of high-altitude bovine populations.</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {[
                      { icon: <ThermometerSun className="w-4 h-4 text-amber-600" />, title: "Thermal Tolerances & Physiology", body: "Yaks thrive in climates from -15°C to -45°C. Their thick skin, near-absent sweat glands, and high butterfat layers make them uniquely cold-adapted. They suffer severe metabolic stress when temperatures exceed 15°C." },
                      { icon: <Layers className="w-4 h-4 text-[#3F7D58]" />, title: "Winter Supplement Block Ratios", body: "ICAR mandates Complete Feed Blocks (CFB) at a strict 60:40 Roughage-to-Concentrate ratio with molasses, mineral mix, and wheat bran during winter pasture decline to prevent weight starvation and milk drops." },
                      { icon: <HeartPulse className="w-4 h-4 text-rose-600" />, title: "Clinical Pathogen Guidelines", body: "FMD is the highest clinical risk to high-altitude yaks. Emergency field treatment involves antiseptic washes and 1% potassium permanganate followed by protective fly-repellent ointment on hoof lesions." },
                      { icon: <Mountain className="w-4 h-4 text-blue-600" />, title: "Registered Indian Breeds", body: "The Arunachali Yak is India's primary officially registered yak breed — compact frame, large black coat, long hair, and excellent climbing agility. The biological backbone of Northeast Himalayan pastoralism." },
                    ].map((card, i) => (
                      <motion.div key={i}
                        className="bg-white/60 p-5 rounded-2xl border border-white/40 shadow-sm space-y-2"
                        initial={noAnim ? {} : { opacity: 0, y: 12 }}
                        animate={noAnim ? {} : { opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.07, duration: 0.28 }}
                        whileHover={noAnim ? {} : { y: -3, scale: 1.02, boxShadow: "0 8px 24px rgba(0,0,0,0.1)" }}
                      >
                        <h3 className="font-serif font-bold text-sm text-[#3F7D58] flex items-center gap-2">{card.icon}{card.title}</h3>
                        <p className="text-xs text-stone-600 leading-relaxed text-justify">{card.body}</p>
                      </motion.div>
                    ))}
                  </div>
                  <div className="p-4 bg-white/40 border border-white/35 rounded-2xl text-xs space-y-1">
                    <span className="font-bold text-[#3F7D58] flex items-center gap-1"><ShieldCheck className="w-4 h-4" />Academic Citation Notice</span>
                    <p className="text-stone-500 leading-relaxed">All information corresponds strictly to publications issued by ICAR-NRCY. Verify with source library before initiating broad field trials.</p>
                  </div>
                </div>
              )}

              {/* ══ RESEARCH PAPERS ══ */}
              {currentTab === "papers" && (
                <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 scrollbar-thin">
                  <div className="border-b border-white/20 pb-4">
                    <h2 className="text-xl font-serif font-bold text-[#3F7D58] flex items-center gap-2"><UploadCloud className="w-5 h-5" />Register Scientific Document</h2>
                    <p className="text-xs text-stone-500">Upload field reports or studies to your backend RAG index.</p>
                  </div>
                  <AnimatePresence>
                    {uploadSuccess && (
                      <motion.div variants={noAnim ? {} : fadeUp} initial="hidden" animate="show" exit="hidden"
                        className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-emerald-800 text-xs flex items-center gap-2 font-bold">
                        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />{uploadSuccess}
                      </motion.div>
                    )}
                    {uploadError && (
                      <motion.div variants={noAnim ? {} : fadeUp} initial="hidden" animate="show" exit="hidden"
                        className="bg-rose-50 border border-rose-200 p-4 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />{uploadError}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-5 space-y-4">
                      <motion.div onDragEnter={handleDrag} onDragOver={handleDrag} onDragLeave={handleDrag} onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer flex flex-col items-center justify-center min-h-[200px] bg-white/40 transition-colors ${dragActive ? "border-[#3F7D58] bg-[#A8D5BA]/20" : "border-white/40 hover:border-[#3F7D58] hover:bg-white/60"}`}
                        whileHover={noAnim ? {} : { scale: 1.01 }} whileTap={noAnim ? {} : { scale: 0.99 }}>
                        <input ref={fileInputRef} type="file" accept=".txt,.md,.pdf" onChange={(e) => e.target.files?.[0] && parseFile(e.target.files[0])} className="hidden" />
                        <UploadCloud className="w-10 h-10 text-stone-400 mb-2" />
                        <h4 className="text-xs font-bold text-stone-700">Drag & Drop File</h4>
                        <p className="text-[10px] text-stone-500 mt-1">Accepts .txt, .md, .pdf</p>
                        <span className="text-[10px] font-mono text-[#3F7D58] bg-[#A8D5BA]/30 px-2 py-0.5 rounded border border-[#3F7D58]/30 mt-3">Browse File</span>
                      </motion.div>
                    </div>
                    <form onSubmit={handleUploadSubmit} className="lg:col-span-7 space-y-4 bg-white/50 p-5 rounded-2xl border border-white/40 shadow-sm">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {([["Paper Title *", "title"], ["Lead Authors", "authors"]] as const).map(([label, field]) => (
                          <div key={field} className="space-y-1">
                            <label className="text-[10px] uppercase font-bold text-stone-500 font-mono">{label}</label>
                            <input type="text" required={field === "title"} value={uploadForm[field]}
                              onChange={(e) => setUploadForm((p) => ({ ...p, [field]: e.target.value }))}
                              className="w-full bg-white/80 px-3 py-2 rounded-xl border border-white/40 text-xs focus:outline-none focus:border-[#3F7D58] focus:ring-1 focus:ring-[#3F7D58] transition-all duration-150" />
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        <div className="space-y-1 col-span-2 sm:col-span-1">
                          <label className="text-[10px] uppercase font-bold text-stone-500 font-mono">Publication</label>
                          <input type="text" value={uploadForm.publication} onChange={(e) => setUploadForm((p) => ({ ...p, publication: e.target.value }))} className="w-full bg-white/80 px-3 py-2 rounded-xl border border-white/40 text-xs focus:outline-none focus:border-[#3F7D58] transition-all duration-150" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-stone-500 font-mono">Year</label>
                          <input type="number" value={uploadForm.year} onChange={(e) => setUploadForm((p) => ({ ...p, year: e.target.value }))} className="w-full bg-white/80 px-3 py-2 rounded-xl border border-white/40 text-xs focus:outline-none focus:border-[#3F7D58] transition-all duration-150" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-stone-500 font-mono">Category</label>
                          <select value={uploadForm.category} onChange={(e) => setUploadForm((p) => ({ ...p, category: e.target.value }))} className="w-full bg-white/80 px-3 py-2 rounded-xl border border-white/40 text-xs focus:outline-none focus:border-[#3F7D58]">
                            <option>Veterinary Medicine</option><option>Nutrition & Feed</option><option>Himalayan Ecosystem</option>
                          </select>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-stone-500 font-mono">Abstract</label>
                        <textarea rows={2} value={uploadForm.abstract} onChange={(e) => setUploadForm((p) => ({ ...p, abstract: e.target.value }))} className="w-full bg-white/80 px-3 py-2 rounded-xl border border-white/40 text-xs focus:outline-none focus:border-[#3F7D58] resize-none transition-all duration-150" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-stone-500 font-mono">Full Content *</label>
                        <textarea rows={5} required value={uploadForm.content} onChange={(e) => setUploadForm((p) => ({ ...p, content: e.target.value }))} className="w-full bg-white/80 px-3 py-2 rounded-xl border border-white/40 text-xs focus:outline-none focus:border-[#3F7D58] resize-none transition-all duration-150" />
                      </div>
                      <motion.button type="submit" disabled={uploadLoading}
                        className="w-full bg-[#3F7D58] hover:bg-[#2e5e41] disabled:opacity-50 text-white py-3 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                        whileHover={noAnim ? {} : { scale: 1.02, filter: "brightness(1.08)" }}
                        whileTap={noAnim ? {} : { scale: 0.97 }}>
                        {uploadLoading ? "Uploading..." : "Upload & Index Document"}
                      </motion.button>
                    </form>
                  </div>
                </div>
              )}

              {/* ══ NOTES ══ */}
              {currentTab === "notes" && (
                <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 scrollbar-thin">
                  <div className="border-b border-white/20 pb-4">
                    <h2 className="text-xl font-serif font-bold text-[#3F7D58] flex items-center gap-2"><FileText className="w-5 h-5" />Field Research Notes</h2>
                    <p className="text-xs text-stone-500">Personal observations and clinical field records (stored locally).</p>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    <form onSubmit={handleSaveNote} className="space-y-4 bg-white/50 p-5 rounded-2xl border border-white/40 shadow-sm">
                      <h3 className="text-sm font-bold text-[#3F7D58]">{editingNoteId ? "Edit Note" : "New Field Note"}</h3>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-stone-500 font-mono">Title *</label>
                        <input type="text" required value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} className="w-full bg-white/80 px-3 py-2 rounded-xl border border-white/40 text-xs focus:outline-none focus:border-[#3F7D58] focus:ring-1 focus:ring-[#3F7D58] transition-all duration-150" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-stone-500 font-mono">Content *</label>
                        <textarea rows={5} required value={noteContent} onChange={(e) => setNoteContent(e.target.value)} className="w-full bg-white/80 px-3 py-2 rounded-xl border border-white/40 text-xs focus:outline-none focus:border-[#3F7D58] resize-none transition-all duration-150" />
                      </div>
                      <div className="flex gap-2">
                        <motion.button type="submit"
                          className="flex-1 bg-[#3F7D58] hover:bg-[#2e5e41] text-white py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                          whileHover={noAnim ? {} : { scale: 1.02 }} whileTap={noAnim ? {} : { scale: 0.97 }}>
                          {editingNoteId ? "Update" : "Save Note"}
                        </motion.button>
                        {editingNoteId && (
                          <motion.button type="button" onClick={() => { setEditingNoteId(null); setNoteTitle(""); setNoteContent(""); }}
                            className="px-4 bg-white/80 hover:bg-white text-stone-600 border border-white/40 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                            whileHover={noAnim ? {} : { scale: 1.02 }} whileTap={noAnim ? {} : { scale: 0.97 }}>
                            Cancel
                          </motion.button>
                        )}
                      </div>
                    </form>
                    <div className="space-y-3">
                      {notes.length === 0 ? (
                        <div className="py-12 border border-dashed border-white/40 rounded-2xl text-center p-6 bg-white/40">
                          <FileText className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                          <p className="text-xs text-stone-600">No notes yet.</p>
                        </div>
                      ) : notes.map((note, i) => (
                        <motion.div key={note.id}
                          className="bg-white/60 border border-white/40 rounded-xl p-4 space-y-2 shadow-sm"
                          initial={noAnim ? {} : { opacity: 0, y: 8 }}
                          animate={noAnim ? {} : { opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.05, duration: 0.22 }}
                          whileHover={noAnim ? {} : { y: -2, boxShadow: "0 6px 18px rgba(0,0,0,0.09)" }}>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-serif font-bold text-stone-800 text-sm">{note.title}</h4>
                            <div className="flex gap-1 shrink-0">
                              <motion.button onClick={() => { setEditingNoteId(note.id); setNoteTitle(note.title); setNoteContent(note.content); }}
                                className="p-1.5 text-stone-400 hover:text-[#3F7D58] hover:bg-emerald-50 rounded-lg cursor-pointer"
                                whileHover={noAnim ? {} : { scale: 1.15 }} whileTap={noAnim ? {} : { scale: 0.9 }}>
                                <Edit2 className="w-3.5 h-3.5" />
                              </motion.button>
                              <motion.button onClick={() => setNotes((p) => p.filter((n) => n.id !== note.id))}
                                className="p-1.5 text-stone-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                                whileHover={noAnim ? {} : { scale: 1.15 }} whileTap={noAnim ? {} : { scale: 0.9 }}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </motion.button>
                            </div>
                          </div>
                          <p className="text-xs text-stone-600 leading-relaxed">{note.content}</p>
                          <span className="text-[10px] text-stone-400 font-mono">{note.date}</span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ══ SETTINGS ══ */}
              {currentTab === "settings" && (
                <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 scrollbar-thin">
                  <div className="border-b border-white/20 pb-4">
                    <h2 className="text-xl font-serif font-bold text-[#3F7D58] flex items-center gap-2"><Settings className="w-5 h-5" />Portal Settings</h2>
                    <p className="text-xs text-stone-500">Configure display options and session preferences.</p>
                  </div>
                  <div className="space-y-4 max-w-xl">
                    {[
                      { title: "Show Sidebar", desc: "Toggle the navigation sidebar.", action: () => setSidebarOpen((p) => !p), active: sidebarOpen, type: "toggle" as const },
                    ].map((item, i) => (
                      <motion.div key={i}
                        className="bg-white/60 border border-white/40 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm"
                        initial={noAnim ? {} : { opacity: 0, y: 8 }}
                        animate={noAnim ? {} : { opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.06, duration: 0.25 }}
                        whileHover={noAnim ? {} : { y: -2, boxShadow: "0 6px 18px rgba(0,0,0,0.09)" }}>
                        <div>
                          <h3 className="text-sm font-bold text-stone-800">{item.title}</h3>
                          <p className="text-xs text-stone-500 mt-0.5">{item.desc}</p>
                        </div>
                        <button onClick={item.action} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${item.active ? "bg-[#3F7D58]" : "bg-stone-300"}`}>
                          <motion.span className="inline-block h-4 w-4 rounded-full bg-white shadow-md"
                            animate={{ x: item.active ? 24 : 4 }} transition={{ type: "spring", stiffness: 400, damping: 25 }} />
                        </button>
                      </motion.div>
                    ))}
                    {[
                      { title: "Clear Chat History", desc: "Reset the current chat session.", label: "Clear", action: () => { setMessages([{ id: "welcome-new", role: "assistant", content: "Hello! I'm your Yak AI Assistant.\n\nHow can I help you today?", sources: [] }]); setCurrentTab("chat"); } },
                      { title: "Clear Local Notes", desc: "Remove all locally stored field notes.", label: "Clear", action: () => { setNotes([]); localStorage.removeItem("yak_notes"); } },
                    ].map((item, i) => (
                      <motion.div key={i}
                        className="bg-white/60 border border-white/40 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm"
                        initial={noAnim ? {} : { opacity: 0, y: 8 }}
                        animate={noAnim ? {} : { opacity: 1, y: 0 }}
                        transition={{ delay: 0.06 + i * 0.06, duration: 0.25 }}
                        whileHover={noAnim ? {} : { y: -2, boxShadow: "0 6px 18px rgba(0,0,0,0.09)" }}>
                        <div>
                          <h3 className="text-sm font-bold text-stone-800">{item.title}</h3>
                          <p className="text-xs text-stone-500 mt-0.5">{item.desc}</p>
                        </div>
                        <motion.button onClick={item.action}
                          className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                          whileHover={noAnim ? {} : { scale: 1.03 }} whileTap={noAnim ? {} : { scale: 0.96 }}>
                          {item.label}
                        </motion.button>
                      </motion.div>
                    ))}
                    <div className="bg-white/40 border border-white/30 rounded-2xl p-4 text-[11px] text-stone-400 font-mono space-y-1">
                      <div className="flex justify-between"><span>Framework</span><span className="text-[#3F7D58] font-bold">Next.js 15 App Router</span></div>
                      <div className="flex justify-between"><span>React</span><span className="text-[#3F7D58] font-bold">19.0</span></div>
                      <div className="flex justify-between"><span>Backend</span><span className="text-[#3F7D58] font-bold">External API (NEXT_PUBLIC_API_URL)</span></div>
                      <div className="flex justify-between"><span>Version</span><span className="text-[#3F7D58] font-bold">2.0.0</span></div>
                    </div>
                  </div>
                </div>
              )}

            </motion.div>{/* /main card */}
          </div>{/* /max-w */}
        </div>{/* /scroll */}
      </main>
    </div>
  );
}
