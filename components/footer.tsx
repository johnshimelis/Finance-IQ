import Link from "next/link"
import { Linkedin, Twitter, Mail } from "lucide-react"

export default function Footer() {
  return (
    <footer className="w-full bg-white border-t border-border">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          {/* Brand Name */}
          <div className="text-2xl font-bold text-[#081D40]">
            Finance<span className="text-[#FFC615]">IQ</span>
          </div>

          {/* Copyright - Center */}
          <div className="text-sm text-muted-foreground">
            © 2025 FinanceIQ. All rights reserved.
          </div>

          {/* Social Links */}
          <div className="flex space-x-4">
            <Link href="#" className="text-muted-foreground hover:text-[#0074C7] transition-colors">
              <Linkedin size={20} />
            </Link>
            <Link href="#" className="text-muted-foreground hover:text-[#0074C7] transition-colors">
              <Twitter size={20} />
            </Link>
            <Link href="#" className="text-muted-foreground hover:text-[#0074C7] transition-colors">
              <Mail size={20} />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
