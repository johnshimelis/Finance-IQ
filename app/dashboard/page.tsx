"use client";
import { useEffect, useState, Suspense } from "react";
import DashboardView from "./dashboardView";

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        // Fetch user details
        const userResponse = await fetch("/api/user");
        if (userResponse.ok) {
          const userData = await userResponse.json();
          setUser(userData.user);
        }
      } catch (err) {
        console.error("Error fetching user details:", err);
      }
    };

    fetchUserDetails();
  }, []);

  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="flex items-center justify-center h-screen">Loading...</div>}>
        <DashboardView />
      </Suspense>
    </div>
  );
}
