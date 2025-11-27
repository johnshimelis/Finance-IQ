"use client"
import Image from "next/image";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import TestimonialBubble from "@/components/TestimonialBubble";
import { requestPasswordReset } from "../actions";
import { useState } from "react";
import { Loader2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePasswordReset = async (formData: FormData) => {
    setError(null);
    setIsSubmitting(true);
    const result = await requestPasswordReset(formData);
    
    if (result?.error) {
      setError(result.error);
    } else if (result?.success) {
      setIsSuccess(true);
      setUserEmail(result.email);
    }
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* White top section */}
      <div className="mb-20" />
      <div className="bg-white pt-10 overflow-y-visible pb-64 flex justify-center">
        {/* <Image src="/fathom-logo.svg" alt="Fathom" width={200} height={40} className="mx-auto" /> */}
      </div>

      {/* Navy blue bottom section */}
      <div className="bg-[#101d41] flex-1 relative overflow-y-visible">
        {/* Main Form Card - positioned to overlap both sections */}
        <div className="bg-white w-full max-w-[650px] p-8 rounded-md shadow-md relative z-10 mx-auto -mt-72">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-[#101d41] mb-2">
              {isSuccess ? "Check Your Email" : "Reset Your Password"}
            </h1>
            <p className="text-muted-foreground">
              {isSuccess 
                ? `We've sent a password reset link to ${userEmail}` 
                : "Enter your email to receive a password reset link"}
            </p>
          </div>

          {isSuccess ? (
            <div className="text-center space-y-6">
              <p className="text-foreground">
                Please check your inbox and click the password reset link.
              </p>
              <p className="text-foreground">
                If you don't see the email, please check your spam folder.
              </p>
              <div className="mt-6">
                <Link href="/log-in" className="text-[#3788d8] hover:underline">
                  Return to login
                </Link>
              </div>
            </div>
          ) : (
            <>
              {error && (
                <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                  {error}
                </div>
              )}
              <form className="space-y-4" action={handlePasswordReset}>
                <Input
                  name="email"
                  type="email"
                  placeholder="Email Address"
                  className="border-border rounded-md p-3 h-12 w-full"
                  disabled={isSubmitting}
                  required
                />

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-[#3788d8] hover:bg-[#3265b8] text-white font-medium py-3 px-4 rounded-md transition-colors mt-4 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting ? "Sending Reset Link..." : "Send Reset Link"}
                </button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-muted-foreground">
                  Remember your password?{" "}
                  <Link 
                    href="/log-in" 
                    className={`text-[#3788d8] ${isSubmitting ? 'pointer-events-none opacity-50' : 'hover:underline'}`}
                  >
                    Back to login
                  </Link>
                </p>
              </div>
            </>
          )}
        </div>
        <div className="overflow-hidden">

          {/* Testimonial bubbles */}
          <TestimonialBubble
            text="Just get it, you need it"
            author="RBMI"
            className="absolute top-[40px] left-[50px]"
          />
          <TestimonialBubble
            text="Game changer in business analytics"
            author="Jonny B"
            className="absolute top-[150px] left-[150px]"
          />
          <TestimonialBubble
            text="Absolute top-notch reporting app"
            author="Overkill"
            className="absolute top-[270px] left-[70px]"
          />
          <TestimonialBubble
            text="Watch your business grow"
            author="Bradford K"
            className="absolute top-[300px] left-[350px]"
          />

          <TestimonialBubble
            text="Creates gorgeous, wildly useful reports"
            author="Jimmy McW"
            className="absolute top-[70px] right-[70px]"
          />
          <TestimonialBubble
            text="Keeps a focus on results that matter"
            author="Nick Sowman"
            className="absolute top-[200px] right-[150px]"
          />
        </div>
      </div>
    </div>
  );
} 