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
            ✨🚀 We're onboarding new users gradually - sign up to get early access.
          </span>
        </div>
        <Link href="/waitlist" className="inline-flex items-center text-white hover:text-[#FFC615] transition-colors font-medium text-sm mt-1">
          Join Waiting List
          <ArrowRight className="ml-1 h-3 w-3" />
        </Link>
      </div>

      {/* Desktop Layout */}
      <div className="hidden md:flex container mx-auto justify-between items-center text-sm md:text-base">
        <div className="flex-1"></div>   
        <div className="text-center flex items-center justify-center">
          <Sparkles className="w-4 h-4 mr-2 text-[#FFC615]" />
          <span className="font-medium">
            ✨🚀 We're onboarding new users gradually - sign up to get early access.
          </span>
        </div>
        <div className="flex-1 flex justify-end">
          <Link href="/waitlist" className="flex items-center text-white hover:text-[#FFC615] transition-colors font-medium">
            Join Waiting List
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}
