import React, { useEffect, useState } from "react";
import { 
  db, 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  handleFirestoreError, 
  OperationType,
  updateDoc,
  doc,
  serverTimestamp,
  addDoc
} from "../lib/firebase";
import { useAuth } from "./FirebaseProvider";
import { Lead, LeadStatus } from "../types";
import { 
  Users, 
  Phone, 
  Mail, 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  XSquare,
  MessageSquare,
  Plus,
  Search,
  Filter,
  LogOut,
  ChevronRight,
  Download,
  Upload,
  Brain,
  Mail as MailIcon,
  CheckSquare,
  Square,
  Trash2,
  AlertCircle,
  Calendar as CalendarIcon
} from "lucide-react";
import Papa from "papaparse";
import { motion, AnimatePresence } from "motion/react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { signOut, auth } from "../lib/firebase";

const STATUS_CONFIG: Record<LeadStatus, { color: string; icon: any; label: string }> = {
  new: { color: "bg-blue-100 text-blue-700 border-blue-200", icon: Clock, label: "New Lead" },
  contacted: { color: "bg-amber-100 text-amber-700 border-amber-200", icon: Phone, label: "Contacted" },
  qualified: { color: "bg-purple-100 text-purple-700 border-purple-200", icon: TrendingUp, label: "Qualified" },
  converted: { color: "bg-green-100 text-green-700 border-green-200", icon: CheckCircle2, label: "Converted" },
  lost: { color: "bg-red-100 text-red-700 border-red-200", icon: XSquare, label: "Lost" },
};

const NotesList: React.FC<{ leadId: string }> = ({ leadId }) => {
  const [notes, setNotes] = useState<any[]>([]);

  useEffect(() => {
    const q = query(
      collection(db, "leads", leadId, "notes"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setNotes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `leads/${leadId}/notes`);
    });

    return unsubscribe;
  }, [leadId]);

  if (notes.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center py-8">
        <MessageSquare className="w-8 h-8 text-gray-200 mb-2" />
        <p className="text-[10px] text-gray-400 font-mono italic uppercase tracking-widest">No follow-up notes yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {notes.map((note) => (
        <div key={note.id} className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-800 leading-relaxed">{note.content}</p>
          <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-gray-400">
            <span className="uppercase tracking-widest">{note.authorName}</span>
            <span>{note.createdAt?.toDate?.().toLocaleString() || "Syncing..."}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

const TaskList: React.FC<{ leadId: string }> = ({ leadId }) => {
  const [tasks, setTasks] = useState<any[]>([]);

  useEffect(() => {
    const q = query(
      collection(db, "leads", leadId, "tasks"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `leads/${leadId}/tasks`);
    });

    return unsubscribe;
  }, [leadId]);

  const toggleTask = async (taskId: string, currentStatus: string) => {
    try {
      await updateDoc(doc(db, "leads", leadId, "tasks", taskId), {
        status: currentStatus === "pending" ? "completed" : "pending"
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `leads/${leadId}/tasks/${taskId}`);
    }
  };

  if (tasks.length === 0) {
    return (
      <div className="py-4 text-center">
        <p className="text-[10px] text-white/20 font-mono italic uppercase tracking-widest">No active mission objectives.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tasks.map((task) => (
        <div key={task.id} className="flex items-center justify-between bg-white/5 p-3 rounded-lg border border-white/5 group">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => toggleTask(task.id, task.status)}
              className="text-white/40 hover:text-white transition-colors"
            >
              {task.status === "completed" ? <CheckSquare className="w-4 h-4 text-green-500" /> : <Square className="w-4 h-4" />}
            </button>
            <span className={`text-xs font-mono uppercase ${task.status === "completed" ? "line-through opacity-30" : "opacity-70"}`}>
              {task.title}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

export const Dashboard = () => {
  const { user } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<LeadStatus | "all">("all");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isScoring, setIsScoring] = useState(false);

  const exportToCSV = () => {
    const headers = ["Name", "Email", "Phone", "Status", "Source", "Created At"];
    const rows = leads.map(l => [
      l.name,
      l.email,
      l.phone || "",
      l.status,
      l.source,
      l.createdAt?.toDate?.().toISOString() || l.createdAt
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `leads_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const runAIScoring = async (lead: Lead) => {
    setIsScoring(true);
    try {
      // Get notes for context
      // Note: In a real app we might fetch these from state or a sub-collection fetch
      // For simplicity in this demo, we'll fetch them once
      const response = await fetch("/api/leads/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          leadData: { name: lead.name, email: lead.email, source: lead.source, status: lead.status },
          notes: [] // In a real app, pass the actual notes content
        }),
      });
      const aiData = await response.json();
      
      // Update lead with AI score in Firestore
      await updateDoc(doc(db, "leads", lead.id), {
        aiScore: aiData,
        updatedAt: serverTimestamp()
      });
      
      if (selectedLead?.id === lead.id) {
        setSelectedLead({ ...selectedLead, aiScore: aiData });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsScoring(false);
    }
  };
  
  const handleCSVImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const importedLeads = results.data as any[];
        let successCount = 0;

        for (const data of importedLeads) {
          try {
            if (!data.name || !data.email) continue;
            await addDoc(collection(db, "leads"), {
              name: data.name,
              email: data.email,
              phone: data.phone || "",
              source: data.source || "CSV_Import",
              status: "new",
              ownerId: user.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
            successCount++;
          } catch (err) {
            console.error("Import error for row:", data, err);
          }
        }
        alert(`Successfully imported ${successCount} leads.`);
        // Reset file input
        e.target.value = "";
      }
    });
  };

  const scheduleFollowUp = (lead: Lead) => {
    const title = encodeURIComponent(`Follow up with ${lead.name} [LeadFlow]`);
    const details = encodeURIComponent(`Inquiry from ${lead.name} (${lead.email}).\nPhone: ${lead.phone || 'N/A'}\nSource: ${lead.source}`);
    const gCalUrl = `https://www.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}`;
    window.open(gCalUrl, "_blank");
  };

  const sendWelcomeEmail = async (lead: Lead) => {
    try {
      const response = await fetch("/api/leads/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          email: lead.email,
          name: lead.name,
          subject: "Welcome to LeadFlow Protocol",
          template: "welcome_v1"
        }),
      });
      const data = await response.json();
      alert(data.message);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "leads"),
      where("ownerId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, 
      (snapshot) => {
        const leadsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Lead[];
        setLeads(leadsData);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, "leads");
      }
    );

    return unsubscribe;
  }, [user]);

  const filteredLeads = leads.filter(lead => {
    const matchesSearch = lead.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         lead.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTab = activeTab === "all" || lead.status === activeTab;
    return matchesSearch && matchesTab;
  });

  const stats = {
    total: leads.length,
    converted: leads.filter(l => l.status === "converted").length,
    conversionRate: leads.length ? Math.round((leads.filter(l => l.status === "converted").length / leads.length) * 100) : 0,
    newToday: leads.filter(l => {
      const today = new Date();
      const createdAt = l.createdAt?.toDate ? l.createdAt.toDate() : new Date(l.createdAt);
      return createdAt.toDateString() === today.toDateString();
    }).length
  };

  const chartData = Object.entries(STATUS_CONFIG).map(([key, config]) => ({
    name: config.label,
    value: leads.filter(l => l.status === key).length,
    color: key === 'new' ? '#facc15' : key === 'contacted' ? '#38bdf8' : key === 'converted' ? '#4ade80' : '#ef4444'
  })).filter(d => d.value > 0);

  const updateLeadStatus = async (leadId: string, newStatus: LeadStatus) => {
    try {
      await updateDoc(doc(db, "leads", leadId), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
      if (selectedLead?.id === leadId) {
        setSelectedLead({ ...selectedLead, status: newStatus });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `leads/${leadId}`);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#050505] text-white">
      {/* Sidebar - Industrial Minimalism */}
      <aside className="w-20 bg-[#111] border-r border-white/10 flex flex-col items-center py-8 gap-12 hidden md:flex">
        <div className="text-[10px] font-black rotate-[-90deg] tracking-widest opacity-40 mb-4 whitespace-nowrap">LEADFLOW_SYSTEM</div>
        
        <nav className="flex flex-col gap-8">
          <button 
            onClick={() => setActiveTab("all")}
            className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${activeTab === "all" ? "bg-white text-black" : "border border-white/20 opacity-40 hover:opacity-100"}`}
          >
            A
          </button>
          {Object.keys(STATUS_CONFIG).map((key) => (
            <button 
              key={key}
              onClick={() => setActiveTab(key as LeadStatus)}
              className={`w-10 h-10 rounded-full border flex items-center justify-center font-bold text-xs transition-all ${activeTab === key ? "bg-white text-black border-white" : "border-white/20 opacity-40 hover:opacity-100"}`}
            >
              {key[0].toUpperCase()}
            </button>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-6 items-center">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse shadow-[0_0_10px_rgba(74,222,128,0.5)]"></div>
          <button onClick={() => signOut(auth)} title="Sign Out" className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center opacity-40 hover:opacity-100 transition-opacity">
            <LogOut className="w-4 h-4" />
          </button>
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 shadow-lg"></div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col p-8 md:p-16 overflow-hidden">
        {/* Massive Header */}
        <header className="flex flex-col xl:flex-row justify-between items-start mb-16 gap-8">
          <div className="flex flex-col">
            <h1 className="text-7xl md:text-9xl font-black leading-[0.8] tracking-tighter">
              LEADS<span className="block bold-stroke">CONTROL</span>
            </h1>
            <div className="mt-8 flex flex-col md:flex-row md:items-center gap-6">
              <p className="text-white/50 text-xs tracking-[0.2em] font-mono uppercase">// Protocol v1.0.4.asia-se1</p>
              <div className="flex bg-white/5 border border-white/10 rounded-full p-1 pl-4">
                <Search className="w-4 h-4 text-white/30 mr-2 mt-2" />
                <input 
                  type="text" 
                  placeholder="FILTER_QUERY..."
                  className="bg-transparent border-none outline-none text-xs font-mono py-2 w-48 text-white placeholder:text-white/20"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2 pr-4 self-end xl:self-start">
            <div className="text-5xl md:text-7xl font-black italic tabular-nums">{stats.conversionRate}%</div>
            <div className="text-[10px] uppercase font-black tracking-widest text-white/40 leading-none">Net Conversion Rank</div>
            <div className="mt-6 flex gap-2">
              <input 
                type="file" 
                id="csv-import" 
                className="hidden" 
                accept=".csv" 
                onChange={handleCSVImport} 
              />
              <label 
                htmlFor="csv-import"
                className="bg-white/5 border border-white/10 text-white px-4 py-3 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-3 h-3" /> Import
              </label>
              <button 
                onClick={exportToCSV}
                className="bg-white/5 border border-white/10 text-white px-4 py-3 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all flex items-center gap-2"
              >
                <Download className="w-3 h-3" /> Export
              </button>
              <button 
                onClick={() => setIsAddModalOpen(true)}
                className="bg-white text-black px-6 py-3 rounded-full text-xs font-black uppercase tracking-widest hover:invert transition-all active:scale-95"
              >
                Initialize Lead +
              </button>
            </div>
          </div>
        </header>

        {/* Stats Grid - Glassy Icons */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
          {[
            { label: "Total Inbound", value: stats.total, color: "bg-white" },
            { label: "Converted Units", value: stats.converted, color: "bg-green-500" },
            { label: "New Entries / 24h", value: stats.newToday, color: "bg-amber-400" },
            { label: "Active Revenue", value: `$${(stats.converted * 1.2).toFixed(1)}K`, color: "bg-blue-500" },
          ].map((stat, i) => (
            <motion.div 
              key={stat.label}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass p-6 rounded-3xl flex flex-col justify-between"
            >
              <div>
                <span className="text-[10px] uppercase font-black tracking-[0.2em] text-white/30 mb-2 block">{stat.label}</span>
                <span className="text-4xl font-bold tracking-tight">{stat.value}</span>
              </div>
              <div className="h-1 w-full bg-white/5 mt-6 overflow-hidden rounded-full">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: "66%" }}
                  className={`h-full ${stat.color} opacity-80`}
                ></motion.div>
              </div>
            </motion.div>
          ))}
        </section>

        {/* Leads Table - High Contrast */}
        <section className="flex-1 overflow-hidden flex flex-col border-t border-white/10 group/table">
          <div className="flex text-[10px] uppercase font-black tracking-widest text-white/40 py-6 px-4">
            <div className="w-[30%]">Lead / Identification</div>
            <div className="w-[30%]">Origin Point</div>
            <div className="w-[20%]">Status</div>
            <div className="w-[20%] text-right pr-8">Actions</div>
          </div>
          
          <div className="flex-1 overflow-y-auto no-scrollbar">
            {filteredLeads.map((lead) => (
              <motion.div 
                layout
                key={lead.id} 
                onClick={() => setSelectedLead(lead)}
                className="flex items-center py-6 px-4 border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer group/row"
              >
                <div className="w-[30%] flex flex-col">
                  <span className="font-bold text-lg tracking-tight uppercase group-hover:text-amber-400 transition-colors">{lead.name}</span>
                  <span className="text-xs font-mono opacity-40 uppercase">{lead.email}</span>
                </div>
                <div className="w-[30%] text-xs font-mono opacity-60 flex items-center">
                  <span className="w-1.5 h-1.5 bg-white/20 rounded-full mr-3"></span>
                  {lead.source}
                </div>
                <div className="w-[20%]">
                  <span className={`text-[9px] px-2.5 py-1 rounded-sm border font-black uppercase tracking-widest ${
                    lead.status === 'new' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
                    lead.status === 'contacted' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                    lead.status === 'converted' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                    'bg-white/5 text-white/40 border-white/10'
                  }`}>
                    {lead.status === 'new' ? '!! NEW_SIGNAL' : lead.status.toUpperCase()}
                  </span>
                </div>
                <div className="w-[20%] text-right font-black text-2xl opacity-0 group-hover/row:opacity-100 transition-opacity pr-8">
                  &rarr;
                </div>
              </motion.div>
            ))}
            {filteredLeads.length === 0 && (
              <div className="py-24 text-center">
                <p className="text-white/20 text-xs font-mono uppercase tracking-[0.3em] font-black italic">No records detected in this sector.</p>
              </div>
            )}
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-12 flex flex-col md:flex-row justify-between items-end gap-6">
          <div className="flex gap-12">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-black text-white/20 tracking-widest">Auth Status</span>
              <span className="font-mono text-xs text-green-400">{user?.emailVerified ? 'VERIFIED' : 'PENDING'}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-black text-white/20 tracking-widest">Storage Node</span>
              <span className="font-mono text-xs text-white/40 italic">FIRESTORE_CLUSTER_SE1</span>
            </div>
          </div>
          <div className="text-[10px] uppercase font-black text-white/10 tracking-tighter self-center md:self-end">
            &copy; 2026 LEADFLOW SYSTEMS INC. // ALL RIGHTS RESERVED
          </div>
        </footer>
      </main>

      {/* Details Modal - Radical Shift */}
      <AnimatePresence>
        {selectedLead && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedLead(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="relative w-full max-w-2xl bg-[#111] h-full ml-auto overflow-hidden flex flex-col border-l border-white/10"
            >
              <div className="p-12 border-b border-white/5 flex justify-between items-start">
                <div className="space-y-4">
                  <span className="text-[10px] font-mono font-black text-indigo-500 uppercase tracking-widest">// LEAD_INSPECTION</span>
                  <h2 className="text-5xl md:text-7xl font-black leading-[0.8] tracking-tighter uppercase">{selectedLead.name}</h2>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-mono text-white/40">{selectedLead.email}</span>
                    <span className="w-1 h-1 bg-white/20 rounded-full"></span>
                    <span className="text-xs font-mono text-white/40 uppercase tracking-tighter">UID: {selectedLead.id.slice(0, 12)}</span>
                  </div>
                </div>
                <button onClick={() => setSelectedLead(null)} className="bold-stroke hover:text-white transition-colors text-3xl font-black italic">CLOSE</button>
              </div>

              <div className="flex-1 overflow-y-auto p-12 space-y-16">
                <div className="grid grid-cols-2 gap-12">
                  <section className="space-y-4 text-sm">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/20">Metadata</h4>
                    <div className="space-y-2 font-mono">
                      <p><span className="text-white/30 uppercase">Status:</span> <span className="ml-2 text-indigo-400">{selectedLead.status}</span></p>
                      <p><span className="text-white/30 uppercase">Source:</span> <span className="ml-2">{selectedLead.source}</span></p>
                      <p><span className="text-white/30 uppercase">Origin:</span> <span className="ml-2">{selectedLead.createdAt?.toDate?.().toLocaleDateString() || 'N/A'}</span></p>
                    </div>
                  </section>
                  <section className="space-y-4">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/20">Lifecycle Mod</h4>
                    <div className="grid grid-cols-2 gap-2">
                       {(Object.keys(STATUS_CONFIG) as LeadStatus[]).map((status) => (
                        <button
                          key={status}
                          onClick={() => updateLeadStatus(selectedLead.id, status)}
                          className={`px-3 py-2 text-[10px] font-black uppercase tracking-widest border transition-all ${
                            selectedLead.status === status 
                              ? "bg-white text-black border-white" 
                              : "border-white/10 text-white/30 hover:border-white/40"
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-2">
                      <button 
                        onClick={() => sendWelcomeEmail(selectedLead)}
                        className="flex items-center justify-center gap-2 px-3 py-2 text-[10px] font-black uppercase tracking-widest border border-white/10 text-white/60 hover:text-white hover:border-white transition-all"
                      >
                        <MailIcon className="w-3 h-3" /> Automation
                      </button>
                      <button 
                        onClick={() => scheduleFollowUp(selectedLead)}
                        className="flex items-center justify-center gap-2 px-3 py-2 text-[10px] font-black uppercase tracking-widest border border-white/10 text-white/60 hover:bg-white hover:text-black transition-all"
                      >
                        <CalendarIcon className="w-3 h-3" /> Schedule
                      </button>
                    </div>
                  </section>
                </div>

                {/* AI Analysis Section */}
                <section className="p-8 bg-indigo-500/10 border border-indigo-500/20 rounded-3xl space-y-4 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Brain className="w-16 h-16" />
                  </div>
                  <div className="flex justify-between items-center">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400">Gemini Lead Analysis</h4>
                    {isScoring ? (
                      <span className="text-[10px] font-mono animate-pulse uppercase">Analyzing_Data...</span>
                    ) : (
                      <button 
                        onClick={() => runAIScoring(selectedLead)}
                        className="text-[10px] font-black uppercase tracking-widest bg-indigo-500 text-white px-3 py-1 rounded-full hover:bg-indigo-400 transition-colors"
                      >
                        {selectedLead.aiScore ? 'Re-Analyze' : 'Analyze Intent'}
                      </button>
                    )}
                  </div>
                  {selectedLead.aiScore ? (
                    <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                       <div className="flex items-baseline gap-4">
                          <span className="text-5xl font-black italic tracking-tighter">{selectedLead.aiScore.score}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded font-black uppercase tracking-widest ${
                            selectedLead.aiScore.priority === 'High' ? 'bg-red-500 text-white' : 
                            selectedLead.aiScore.priority === 'Medium' ? 'bg-amber-500 text-black' : 
                            'bg-blue-500 text-white'
                          }`}>
                            Priority: {selectedLead.aiScore.priority}
                          </span>
                       </div>
                       <p className="text-xs text-white/70 italic font-medium leading-relaxed max-w-lg">
                         " {selectedLead.aiScore.reasoning} "
                       </p>
                    </div>
                  ) : (
                    <p className="text-[10px] text-white/30 font-mono italic uppercase tracking-widest">Awaiting AI inference protocol...</p>
                  )}
                </section>

                {/* Tasks Section */}
                <section className="space-y-6">
                  <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/20 border-b border-white/5 pb-4 flex justify-between">
                    Mission Objectives
                    <span className="font-mono text-green-500">SYSTEM_OPTIMAL</span>
                  </h4>
                  <TaskList leadId={selectedLead.id} />
                  <form 
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const input = e.currentTarget.elements.namedItem("task") as HTMLInputElement;
                      const title = input.value.trim();
                      if (!title) return;
                      try {
                        await addDoc(collection(db, "leads", selectedLead.id, "tasks"), {
                          title,
                          status: "pending",
                          createdAt: serverTimestamp()
                        });
                        input.value = "";
                      } catch (err) {
                        handleFirestoreError(err, OperationType.CREATE, `leads/${selectedLead.id}/tasks`);
                      }
                    }}
                    className="flex gap-2"
                  >
                    <input 
                      name="task"
                      autoComplete="off"
                      placeholder="NEW_OBJECTIVE..." 
                      className="flex-1 bg-white/5 border border-white/10 px-4 py-2 font-mono text-[10px] text-white outline-none focus:border-green-500 transition-colors uppercase"
                    />
                    <button type="submit" className="bg-white text-black px-4 text-[10px] font-black uppercase tracking-widest hover:invert transition-all">Add</button>
                  </form>
                </section>

                <section className="space-y-8 flex-1">
                  <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/20 border-b border-white/5 pb-4 flex justify-between">
                    Internal Comms
                    <span className="font-mono text-indigo-500">READY_FOR_INPUT</span>
                  </h4>
                  <NotesList leadId={selectedLead.id} />
                  <form 
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const input = e.currentTarget.elements.namedItem("note") as HTMLInputElement;
                      const content = input.value.trim();
                      if (!content) return;
                      try {
                        await addDoc(collection(db, "leads", selectedLead.id, "notes"), {
                          content,
                          createdAt: serverTimestamp(),
                          authorId: user?.uid,
                          authorName: user?.displayName || user?.email
                        });
                        input.value = "";
                      } catch (err) {
                        handleFirestoreError(err, OperationType.CREATE, `leads/${selectedLead.id}/notes`);
                      }
                    }}
                    className="mt-8"
                  >
                    <input 
                      name="note"
                      autoComplete="off"
                      placeholder="APPEND_NEW_FOLLOWUP..." 
                      className="w-full bg-white/5 border-b-2 border-white/10 px-0 py-4 font-mono text-xs text-white outline-none focus:border-indigo-500 transition-colors uppercase"
                    />
                  </form>
                </section>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Lead Modal - Glass Overlay */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
             <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xl"
            />
            <motion.form 
              onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const data = {
                  name: (formData.get("name") as string).toUpperCase(),
                  email: formData.get("email") as string,
                  phone: formData.get("phone") as string,
                  source: formData.get("source") as string,
                  status: "new" as LeadStatus,
                  ownerId: user?.uid,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp()
                };
                try {
                  await addDoc(collection(db, "leads"), data);
                  setIsAddModalOpen(false);
                } catch (err) {
                  handleFirestoreError(err, OperationType.CREATE, "leads");
                }
              }}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-xl glass p-12 rounded-[32px] overflow-hidden"
            >
              <div className="mb-12">
                <h2 className="text-5xl font-black italic tracking-tighter uppercase mb-2">Initialize</h2>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></span>
                  <p className="text-[10px] text-white/40 font-mono uppercase tracking-[0.2em] italic">Manual Entry Protocol active // Port 3000</p>
                </div>
              </div>

              <div className="space-y-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-white/30 tracking-widest">Identified Name *</label>
                  <input required name="name" type="text" className="w-full bg-white/5 border-b border-white/20 p-3 font-bold uppercase transition-colors outline-none focus:border-indigo-500" />
                </div>
                <div className="grid grid-cols-2 gap-8">
                   <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-white/30 tracking-widest">Email Contact *</label>
                    <input required name="email" type="email" className="w-full bg-white/5 border-b border-white/20 p-3 font-mono text-xs transition-colors outline-none focus:border-indigo-500" />
                  </div>
                   <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-white/30 tracking-widest">Telecom Line</label>
                    <input name="phone" type="tel" className="w-full bg-white/5 border-b border-white/20 p-3 font-mono text-xs transition-colors outline-none focus:border-indigo-500" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-white/30 tracking-widest">Traffic Origin</label>
                  <select name="source" className="w-full bg-white/5 border-b border-white/20 p-3 text-xs font-black uppercase outline-none focus:border-indigo-500 transition-colors">
                    <option value="Website" className="bg-[#111]">Website Form</option>
                    <option value="LinkedIn" className="bg-[#111]">LinkedIn</option>
                    <option value="Referral" className="bg-[#111]">Referral</option>
                    <option value="Inbound Call" className="bg-[#111]">Inbound Call</option>
                  </select>
                </div>
              </div>

              <div className="mt-16 flex justify-between items-center">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="text-[10px] font-black uppercase tracking-widest text-white/20 hover:text-white transition-colors">ABORT_ENTRY</button>
                <button type="submit" className="bg-indigo-600 hover:bg-white hover:text-black py-4 px-12 rounded-full text-xs font-black uppercase tracking-widest shadow-[0_0_30px_rgba(79,70,229,0.3)] transition-all">Submit Protocol</button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
