import React, { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import DashboardLayout from "@/components/DashboardLayout";
import { History, Download } from "lucide-react";
import { jsPDF } from "jspdf";
import { getRiskLevel, getRecommendation } from "@/lib/security";

interface Assessment {
  score: number;
  riskLevel: string;
  answers: string[];
  timestamp: { toDate?: () => Date } | null;
}

const HistoryPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const q = query(
        collection(db, "assessments"),
        where("userId", "==", user.uid),
        orderBy("timestamp", "desc")
      );
      const snap = await getDocs(q);
      setAssessments(snap.docs.map((d) => d.data() as Assessment));
      setLoading(false);
    };
    fetch();
  }, [user]);

  const downloadPDF = (a: Assessment) => {
    const risk = getRiskLevel(a.score);
    const rec = getRecommendation(risk.level);
    const pdf = new jsPDF();
    pdf.setFontSize(20);
    pdf.text("Risk Assessment Report", 20, 25);
    pdf.setFontSize(12);
    pdf.text(`Name: ${profile?.fullName}`, 20, 45);
    pdf.text(`Email: ${profile?.email}`, 20, 55);
    pdf.text(`Score: ${a.score} / 150`, 20, 65);
    pdf.text(`Risk Level: ${a.riskLevel}`, 20, 75);
    pdf.text(`Date: ${a.timestamp?.toDate?.()?.toLocaleDateString() || "N/A"}`, 20, 85);
    pdf.text("Recommendation:", 20, 100);
    const lines = pdf.splitTextToSize(rec, 170);
    pdf.text(lines, 20, 110);
    pdf.save(`report-${a.score}.pdf`);
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl">
        <h2 className="text-xl font-bold text-foreground mb-6 flex items-center gap-2" style={{ lineHeight: "1.2" }}>
          <History className="w-5 h-5 text-primary" />
          Risk Assessment History
        </h2>

        {loading ? (
          <div className="text-muted-foreground text-sm">Loading...</div>
        ) : assessments.length === 0 ? (
          <div className="bg-card rounded-xl border border-border p-12 text-center">
            <p className="text-muted-foreground">No assessments yet. Complete your first assessment on the Dashboard.</p>
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-border overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-secondary/50">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">#</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Date</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Score</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Risk Level</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {assessments.map((a, i) => {
                  const risk = getRiskLevel(a.score);
                  return (
                    <tr key={i} className="border-b border-border last:border-0 hover:bg-secondary/30 transition-colors">
                      <td className="px-6 py-4 text-sm text-muted-foreground tabular-nums">{i + 1}</td>
                      <td className="px-6 py-4 text-sm text-card-foreground">
                        {a.timestamp?.toDate?.()?.toLocaleDateString() || "N/A"}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold tabular-nums" style={{ color: risk.color }}>
                        {a.score}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium"
                          style={{
                            backgroundColor: `${risk.color}20`,
                            color: risk.color,
                          }}
                        >
                          {a.riskLevel}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => downloadPDF(a)}
                          className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default HistoryPage;
