import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { collection, addDoc, query, where, orderBy, getDocs, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  SECURITY_QUESTIONS,
  calculateRiskScore,
  getRiskLevel,
  getRecommendation,
} from "@/lib/security";
import DashboardLayout from "@/components/DashboardLayout";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { Shield, TrendingUp, TrendingDown, FileText, Mail, Download, CheckCircle } from "lucide-react";
import { jsPDF } from "jspdf";
import emailjs from "@emailjs/browser";
import { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY } from "@/lib/emailjs";
import * as XLSX from "xlsx";

interface HistoryItem {
  score: number;
  riskLevel: string;
  timestamp: { toDate?: () => Date } | null;
}

const DashboardPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [answers, setAnswers] = useState<string[]>(Array(10).fill(""));
  const [submitted, setSubmitted] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const score = calculateRiskScore(answers);
  const risk = getRiskLevel(score);
  const recommendation = getRecommendation(risk.level);

  useEffect(() => {
    if (!user) return;
    const fetchHistory = async () => {
      const q = query(
        collection(db, "assessments"),
        where("userId", "==", user.uid),
        orderBy("timestamp", "desc")
      );
      const snap = await getDocs(q);
      setHistory(snap.docs.map((d) => d.data() as HistoryItem));
    };
    fetchHistory();
  }, [user, submitted]);

  const prevScore = history.length > 0 ? history[0].score : null;
  const changePercent =
    prevScore !== null && prevScore > 0
      ? (((score - prevScore) / prevScore) * 100).toFixed(1)
      : null;

  const handleSubmit = () => {
    if (answers.some((a) => !a)) return;
    setSubmitted(true);
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await addDoc(collection(db, "assessments"), {
        userId: user.uid,
        score,
        riskLevel: risk.level,
        answers,
        timestamp: serverTimestamp(),
      });
      setSubmitted(false);
      setAnswers(Array(10).fill(""));
    } catch (err) {
      console.error("Save failed:", err);
    } finally {
      setSaving(false);
    }
  };

  const handlePDF = () => {
    const pdf = new jsPDF();
    pdf.setFontSize(20);
    pdf.text("Risk Assessment Report", 20, 25);
    pdf.setFontSize(12);
    pdf.text(`Name: ${profile?.fullName}`, 20, 45);
    pdf.text(`Email: ${profile?.email}`, 20, 55);
    pdf.text(`Score: ${score} / 150`, 20, 65);
    pdf.text(`Risk Level: ${risk.level}`, 20, 75);
    pdf.text(`Date: ${new Date().toLocaleDateString()}`, 20, 85);
    pdf.text("Recommendation:", 20, 100);
    const lines = pdf.splitTextToSize(recommendation, 170);
    pdf.text(lines, 20, 110);
    pdf.save("risk-assessment-report.pdf");
  };

 const handleEmail = async () => {
  console.log("Sending to:", user?.email);

  try {
    await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      {
        to_name: profile?.fullName,
        to_email: user?.email,
        score: score.toString(),
        risk_level: risk.level,
        recommendation,
        date: new Date().toLocaleDateString(),
      },
      EMAILJS_PUBLIC_KEY
    );

    setEmailSent(true);
    setTimeout(() => setEmailSent(false), 3000);
  } catch (err) {
    console.error("Email failed:", err);
  }
};

  const handleExcel = () => {
    const data = history.map((h, i) => ({
      "#": i + 1,
      Score: h.score,
      "Risk Level": h.riskLevel,
      Date: h.timestamp?.toDate?.()?.toLocaleDateString() || "N/A",
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "History");
    XLSX.writeFile(wb, "risk-history.xlsx");
  };

  // Chart data
  const answerDist = [
    { name: "Yes", value: answers.filter((a) => a === "yes").length, color: "hsl(142,71%,45%)" },
    { name: "No", value: answers.filter((a) => a === "no").length, color: "hsl(0,72%,51%)" },
    { name: "Not Sure", value: answers.filter((a) => a === "not_sure").length, color: "hsl(38,92%,50%)" },
  ].filter((d) => d.value > 0);

  const barData = answers.map((a, i) => ({
    name: `Q${i + 1}`,
    score: a === "yes" ? 0 : a === "not_sure" ? 8 : a === "no" ? 15 : 0,
  }));

  const trendData = [...history]
    .reverse()
    .slice(-10)
    .map((h, i) => ({
      name: `#${i + 1}`,
      score: h.score,
    }));

  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-6xl">
        {/* Profile Card */}
        <div className="animate-fade-in-up">
          <div className="bg-card rounded-xl border border-border p-6 flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
              {profile?.fullName?.charAt(0)}
            </div>
            <div>
              <h3 className="font-semibold text-card-foreground">{profile?.fullName}</h3>
              <p className="text-sm text-muted-foreground">{profile?.email}</p>
              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary capitalize">
                {profile?.role}
              </span>
            </div>
          </div>
        </div>

        {/* Assessment Form */}
        {!submitted ? (
          <div className="animate-fade-in-up" style={{ animationDelay: "80ms" }}>
            <div className="bg-card rounded-xl border border-border p-6">
              <h3 className="text-lg font-semibold text-card-foreground mb-6 flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Risk Assessment
              </h3>
              <div className="space-y-4">
                {SECURITY_QUESTIONS.map((q, i) => (
                  <div key={i} className="p-4 rounded-lg bg-secondary/50 border border-border">
                    <p className="text-sm font-medium text-card-foreground mb-3">
                      {i + 1}. {q}
                    </p>
                    <div className="flex gap-3">
                      {[
                        { value: "yes", label: "Yes" },
                        { value: "no", label: "No" },
                        { value: "not_sure", label: "Not Sure" },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => {
                            const next = [...answers];
                            next[i] = opt.value;
                            setAnswers(next);
                          }}
                          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all active:scale-[0.97] ${
                            answers[i] === opt.value
                              ? "bg-primary text-primary-foreground"
                              : "bg-card border border-border text-card-foreground hover:bg-accent"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={handleSubmit}
                disabled={answers.some((a) => !a)}
                className="mt-6 px-8 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                Calculate Risk Score
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Results */}
            <div className="animate-fade-in-up">
              <div className="bg-card rounded-xl border border-border p-6">
                <h3 className="text-lg font-semibold text-card-foreground mb-4">Assessment Result</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-secondary/50 border border-border text-center">
                    <p className="text-sm text-muted-foreground mb-1">Score</p>
                    <p className="text-3xl font-bold tabular-nums" style={{ color: risk.color }}>
                      {score}
                    </p>
                    <p className="text-xs text-muted-foreground">out of 150</p>
                  </div>
                  <div className="p-4 rounded-lg bg-secondary/50 border border-border text-center">
                    <p className="text-sm text-muted-foreground mb-1">Risk Level</p>
                    <p className="text-2xl font-bold" style={{ color: risk.color }}>
                      {risk.level}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-secondary/50 border border-border text-center">
                    <p className="text-sm text-muted-foreground mb-1">Trend</p>
                    {changePercent !== null ? (
                      <div className="flex items-center justify-center gap-1">
                        {Number(changePercent) > 0 ? (
                          <TrendingUp className="w-5 h-5 text-destructive" />
                        ) : (
                          <TrendingDown className="w-5 h-5 text-success" />
                        )}
                        <span
                          className="text-2xl font-bold tabular-nums"
                          style={{
                            color: Number(changePercent) > 0 ? "hsl(var(--destructive))" : "hsl(var(--success))",
                          }}
                        >
                          {Math.abs(Number(changePercent))}%
                        </span>
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-sm">First assessment</p>
                    )}
                  </div>
                </div>
                <div className="mt-4 p-4 rounded-lg bg-accent/30 border border-border">
                  <p className="text-sm font-medium text-card-foreground mb-1">Recommendation</p>
                  <p className="text-sm text-muted-foreground">{recommendation}</p>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in-up" style={{ animationDelay: "80ms" }}>
              <div className="bg-card rounded-xl border border-border p-6">
                <h4 className="text-sm font-semibold text-card-foreground mb-4">Answer Distribution</h4>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={answerDist} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={4}>
                      {answerDist.map((d, i) => (
                        <Cell key={i} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-4 mt-2">
                  {answerDist.map((d) => (
                    <div key={d.name} className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                      <span className="text-xs text-muted-foreground">{d.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-card rounded-xl border border-border p-6">
                <h4 className="text-sm font-semibold text-card-foreground mb-4">Score per Question</h4>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip />
                    <Bar dataKey="score" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-card rounded-xl border border-border p-6">
                <h4 className="text-sm font-semibold text-card-foreground mb-4">Risk Trend</h4>
                {trendData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-sm text-muted-foreground">
                    No previous assessments
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-3 animate-fade-in-up" style={{ animationDelay: "160ms" }}>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                <CheckCircle className="w-4 h-4" />
                {saving ? "Saving..." : "Save Assessment"}
              </button>
              <button
                onClick={handlePDF}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-card border border-border text-card-foreground text-sm font-medium hover:bg-accent active:scale-[0.98] transition-all"
              >
                <FileText className="w-4 h-4" />
                Download PDF
              </button>
              <button
                onClick={handleEmail}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-card border border-border text-card-foreground text-sm font-medium hover:bg-accent active:scale-[0.98] transition-all"
              >
                <Mail className="w-4 h-4" />
                {emailSent ? "Email Sent!" : "Email Report"}
              </button>
              <button
                onClick={handleExcel}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-card border border-border text-card-foreground text-sm font-medium hover:bg-accent active:scale-[0.98] transition-all"
              >
                <Download className="w-4 h-4" />
                Export Excel
              </button>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default DashboardPage;
