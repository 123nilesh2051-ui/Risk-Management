import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { doc, updateDoc } from "firebase/firestore";
import { updatePassword } from "firebase/auth";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import DashboardLayout from "@/components/DashboardLayout";
import { User, Lock, Calendar, BarChart3 } from "lucide-react";
import { sanitizeInput } from "@/lib/security";

const ProfilePage: React.FC = () => {
  const { user, profile } = useAuth();
  const [name, setName] = useState(profile?.fullName || "");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [totalAssessments, setTotalAssessments] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchCount = async () => {
      const q = query(collection(db, "assessments"), where("userId", "==", user.uid));
      const snap = await getDocs(q);
      setTotalAssessments(snap.size);
    };
    fetchCount();
  }, [user]);

  useEffect(() => {
    if (profile?.fullName) setName(profile.fullName);
  }, [profile]);

  const handleUpdateName = async () => {
    if (!user) return;
    const clean = sanitizeInput(name.trim());
    if (!clean) return;
    try {
      await updateDoc(doc(db, "users", user.uid), { fullName: clean });
      setMessage("Name updated successfully.");
      setTimeout(() => setMessage(""), 3000);
    } catch {
      setMessage("Failed to update name.");
    }
  };

  const handleUpdatePassword = async () => {
    if (!user || newPassword.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }
    try {
      await updatePassword(user, newPassword);
      setNewPassword("");
      setMessage("Password updated successfully.");
      setTimeout(() => setMessage(""), 3000);
    } catch {
      setMessage("Failed to update password. You may need to re-login.");
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl space-y-6">
        <h2 className="text-xl font-bold text-foreground" style={{ lineHeight: "1.2" }}>Profile Settings</h2>

        {message && (
          <div className="p-3 rounded-lg bg-primary/10 text-primary text-sm border border-primary/20">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-card rounded-xl border border-border p-5 flex items-center gap-3">
            <Calendar className="w-5 h-5 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Account Created</p>
              <p className="text-sm font-medium text-card-foreground">
  {profile?.createdAt
    ? profile.createdAt.toDate().toLocaleString()
    : "N/A"}
</p>
            </div>
          </div>
          <div className="bg-card rounded-xl border border-border p-5 flex items-center gap-3">
            <BarChart3 className="w-5 h-5 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Total Assessments</p>
              <p className="text-sm font-medium text-card-foreground tabular-nums">{totalAssessments}</p>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border p-6 space-y-4">
          <h3 className="font-semibold text-card-foreground flex items-center gap-2">
            <User className="w-4 h-4" />
            Update Name
          </h3>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg bg-secondary border border-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            onClick={handleUpdateName}
            className="px-6 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all"
          >
            Save Name
          </button>
        </div>

        <div className="bg-card rounded-xl border border-border p-6 space-y-4">
          <h3 className="font-semibold text-card-foreground flex items-center gap-2">
            <Lock className="w-4 h-4" />
            Update Password
          </h3>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 8 characters)"
            className="w-full px-4 py-2.5 rounded-lg bg-secondary border border-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            onClick={handleUpdatePassword}
            className="px-6 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all"
          >
            Update Password
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProfilePage;
