import Link from "next/link"
import { ArrowRight, Sparkles } from "lucide-react"

export default function AnnouncementBar() {
  return (
    <div className="w-full bg-gradient-to-r from-[#3788d8] to-[#3265b8] text-white py-2 md:py-3 px-3 md:px-4">
      {/* Mobile Layout */}
      <div className="md:hidden text-center text-sm">
        <div className="flex items-center justify-center mb-1">
          <Sparkles className="w-3 h-3 mr-1 text-[#FFC615]" />
          <span className="font-medium">
            🚀 New: Connect NetSuite in 15 min
          </span>
        </div>
        <div className="text-xs opacity-90">
          AI-powered insights ready instantly
        </div>
        <Link href="/sign-up" className="inline-flex items-center text-white hover:text-[#FFC615] transition-colors font-medium text-sm mt-1">
          Try Free Now
          <ArrowRight className="ml-1 h-3 w-3" />
        </Link>
      </div>

      {/* Desktop Layout */}
      <div className="hidden md:flex container mx-auto justify-between items-center text-sm md:text-base">
        <div className="flex-1"></div>   
        <div className="text-center flex items-center justify-center">
          <Sparkles className="w-4 h-4 mr-2 text-[#FFC615]" />
          <span className="font-medium">
            🚀 New: Connect your NetSuite data in 15 minutes — AI-powered financial insights ready instantly
          </span>
        </div>
        <div className="flex-1 flex justify-end">
          <Link href="/sign-up" className="flex items-center text-white hover:text-[#FFC615] transition-colors font-medium">
            Try Free Now
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}
