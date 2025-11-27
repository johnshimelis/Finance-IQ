"use client"

import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import { User, UserCog, LogOut } from "lucide-react";
import { NotificationIcon } from "@/app/components/NotificationIcon";

export default function NavbarPostOnboarding() {
  const [user, setUser] = useState<any>(null);
  const [displayName, setDisplayName] = useState("");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setUser(data.session.user);
        const email = data.session.user.email || "";
        const username = email.split("@")[0];
        setDisplayName(username);
      }
    };
    fetchUser();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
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

  return (
    <header className="flex h-14 items-center justify-between bg-[#081D40] px-4 text-white w-full shadow">
      <div className="flex items-center">
        <Link href="/" className="flex items-center">
          <span className="mr-2 font-bold text-lg">
            Finance<span className="text-[#FFC615]">IQ</span>
          </span>
        </Link>
      </div>
      <div className="flex items-center space-x-4">
        <NotificationIcon />
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setUserMenuOpen((v) => !v)}
            className="flex items-center justify-center rounded-full h-8 w-8 bg-[#0074C7] hover:bg-[#59C1E8] transition-colors"
            aria-label="User menu"
          >
            <User className="h-5 w-5" />
          </button>
          {userMenuOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-[#081D40] border border-[#0074C7]/20 ring-1 ring-black ring-opacity-5 z-10">
              <div className="py-1">
                {user && (
                  <div className="px-4 py-2 text-sm text-[#59C1E8] border-b border-[#0074C7]/20">
                    <p className="font-medium truncate">{displayName}</p>
                  </div>
                )}
                <Link
                  href="/profile"
                  className="flex items-center px-4 py-2 text-sm text-gray-300 hover:bg-[#0074C7]/20 hover:text-[#FFC615] transition-colors"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <UserCog className="mr-2 h-4 w-4" />
                  <span>Edit Profile</span>
                </Link>
                <button
                  onClick={handleSignOut}
                  className="flex w-full items-center px-4 py-2 text-sm text-gray-300 hover:bg-[#0074C7]/20 hover:text-[#FFC615] transition-colors"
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