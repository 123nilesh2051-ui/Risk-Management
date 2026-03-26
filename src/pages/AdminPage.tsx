import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import DashboardLayout from "@/components/DashboardLayout";
import { Users, ShieldAlert, BarChart3, Activity } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";

const AdminPage: React.FC = () => {
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalAssessments, setTotalAssessments] = useState(0);
  const [highRiskCount, setHighRiskCount] = useState(0);
  const [riskDistribution, setRiskDistribution] = useState<{ name: string; count: number; fill: string }[]>([]);

  useEffect(() => {
    const fetchStats = async () => {
      const usersSnap = await getDocs(collection(db, "users"));
      setTotalUsers(usersSnap.size);

      const assessSnap = await getDocs(collection(db, "assessments"));
      setTotalAssessments(assessSnap.size);

      const highRiskQ = query(collection(db, "assessments"), where("riskLevel", "==", "High"));
      const highSnap = await getDocs(highRiskQ);
      setHighRiskCount(highSnap.size);

      let low = 0, medium = 0, high = 0;
      assessSnap.docs.forEach((d) => {
        const level = d.data().riskLevel;
        if (level === "Low") low++;
        else if (level === "Medium") medium++;
        else high++;
      });
      setRiskDistribution([
        { name: "Low", count: low, fill: "hsl(142,71%,45%)" },
        { name: "Medium", count: medium, fill: "hsl(38,92%,50%)" },
        { name: "High", count: high, fill: "hsl(0,72%,51%)" },
      ]);
    };
    fetchStats();
  }, []);

  const stats = [
    { label: "Total Users", value: totalUsers, icon: Users, color: "text-primary" },
    { label: "Total Assessments", value: totalAssessments, icon: BarChart3, color: "text-info" },
    { label: "High Risk Users", value: highRiskCount, icon: ShieldAlert, color: "text-destructive" },
    { label: "Avg Score", value: totalAssessments > 0 ? "—" : "N/A", icon: Activity, color: "text-warning" },
  ];

  return (
    <DashboardLayout>
      <div className="max-w-5xl space-y-8">
        <h2 className="text-xl font-bold text-foreground" style={{ lineHeight: "1.2" }}>Admin Panel</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s, i) => (
            <div
              key={i}
              className="bg-card rounded-xl border border-border p-5 animate-fade-in-up"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-center justify-between mb-3">
                <s.icon className={`w-5 h-5 ${s.color}`} />
              </div>
              <p className="text-2xl font-bold text-card-foreground tabular-nums">{s.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-card rounded-xl border border-border p-6">
          <h3 className="text-sm font-semibold text-card-foreground mb-4">Risk Level Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={riskDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {riskDistribution.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminPage;
