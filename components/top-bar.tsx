"use client";

import { LogOut, User, UserCog } from "lucide-react";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import NetSuiteInstanceSelector from "@/app/components/NetSuiteInstanceSelector";
import { NotificationIcon } from "@/app/components/NotificationIcon";
import { useOptimisticNavigation } from "@/app/context/OptimisticNavigationContext";
import { ThemeToggle } from "@/components/theme-toggle";

export default function TopBar() {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [displayName, setDisplayName] = useState("");
  const userMenuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const { optimisticPathname } = useOptimisticNavigation();

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setUser(data.session.user);

        // Extract username from email (everything before @)
        const email = data.session.user.email || "";
        const username = email.split("@")[0];
        setDisplayName(username);

        // Calculate trial period
        const createdDate = new Date(data.session.user.created_at);
        const currentDate = new Date();
        const trialDays = 14;
        const trialEndDate = new Date(createdDate);
        trialEndDate.setDate(createdDate.getDate() + trialDays);

        if (currentDate <= trialEndDate) {
          const remainingDays = Math.ceil(
            (trialEndDate.getTime() - currentDate.getTime()) /
              (1000 * 60 * 60 * 24)
          );
          setDisplayName(`${username} (${remainingDays} days left)`);
        } else {
          setDisplayName(`${username} (Trial expired)`);
        }
      }
    };

    fetchUser();
  }, []);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUserMenuOpen(false);
    router.push("/log-in");
  };

  const toggleUserMenu = () => {
    setUserMenuOpen(!userMenuOpen);
  };

  return (
    <header className="relative flex h-14 items-center justify-between bg-[#081D40] dark:bg-gray-900 px-4 text-white dark:text-gray-100">
      <div className="flex items-center min-w-0 flex-1">
        {/* NetSuite Instance Selector */}
        <div className="flex-shrink-0">
          <NetSuiteInstanceSelector />
        </div>
      </div>

      <div className="flex items-center space-x-2 xl:space-x-4 flex-shrink-0">
        <ThemeToggle />
        <NotificationIcon />
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={toggleUserMenu}
            className={`flex items-center justify-center rounded-full h-8 w-8 bg-[#0074C7] dark:bg-blue-600 hover:bg-[#59C1E8] dark:hover:bg-blue-700 transition-colors ${
              optimisticPathname.includes("/profile")
                ? "ring-2 ring-[#fff] ring-offset-1 ring-offset-[#081D40] dark:ring-offset-gray-900"
                : ""
            }`}
            aria-label="User menu"
          >
            <User className="h-5 w-5" />
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-[#081D40] dark:bg-gray-800 border border-[#0074C7]/20 dark:border-gray-600 ring-1 ring-black dark:ring-gray-700 ring-opacity-5 z-[999999999]">
              <div className="py-1">
                {user && (
                  <div className="px-4 py-2 text-sm text-[#59C1E8] dark:text-blue-400 border-b border-[#0074C7]/20 dark:border-gray-600">
                    <p className="font-medium truncate">{displayName}</p>
                  </div>
                )}
                <Link
                  href="/profile"
                  className="flex items-center px-4 py-2 text-sm text-gray-300 dark:text-gray-300 hover:bg-[#0074C7]/20 dark:hover:bg-blue-600/20 hover:text-[#FFC615] dark:hover:text-yellow-400 transition-colors"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <UserCog className="mr-2 h-4 w-4" />
                  <span>Edit Profile</span>
                </Link>
                <button
                  onClick={handleSignOut}
                  className="flex w-full items-center px-4 py-2 text-sm text-gray-300 dark:text-gray-300 hover:bg-[#0074C7]/20 dark:hover:bg-blue-600/20 hover:text-[#FFC615] dark:hover:text-yellow-400 transition-colors"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

