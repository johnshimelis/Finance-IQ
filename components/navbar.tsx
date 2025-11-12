import Link from "next/link";
import { Button } from "@/components/ui/button";
import { createClient } from "@/utils/supabase/client";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const pathname = usePathname();
  const isHomepage = pathname === "/";

  useEffect(() => {
    const checkAuthStatus = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      setIsLoggedIn(!!data.session);
    };

    checkAuthStatus();
  }, []);

  return (
    <nav className="w-full bg-[#081D40] py-4 px-4">
      <div className="container mx-auto flex items-center">
        <Link href="/" className="mr-auto">
          <FinanceIQLogo />
        </Link>

        <div className="flex items-center space-x-2 md:space-x-4 ml-12 md:ml-24">
          {isLoggedIn ? (
            <Link href="/post-onboarding">
              <Button className="bg-[#FFC615] hover:bg-[#FFC615]/90 text-[#081D40] border-none font-semibold">
                Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link
                href="/log-in"
                className="px-4 py-2 border-2 border-white/30 rounded-lg text-white hover:border-[#3788d8] hover:text-[#3788d8] transition-all duration-300"
              >
                Login
              </Link>
              <Link href="/waitlist">
                <Button className="bg-[#FFC615] hover:bg-[#FFC615]/90 text-[#081D40] border-none font-semibold">
                  <span className="hidden sm:inline">Join Waiting List</span>
                  <span className="sm:hidden">Join List</span>
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

function FinanceIQLogo() {
  return (
    <div className="flex items-center">
      <div className="text-2xl font-bold text-white">
        Finance<span className="text-[#FFC615]">IQ</span>
      </div>
    </div>
  );
}
