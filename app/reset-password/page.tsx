"use client"
import Image from "next/image";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import TestimonialBubble from "@/components/TestimonialBubble";
import { resetPassword } from "@/app/(auth)/actions";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

export default function ResetPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  
  // Check if user is authenticated for password reset
  useEffect(() => {
    const checkSession = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();     
      
      if (data.session) {
        setIsAuthenticated(true);
      } else {
        // If no session, redirect to forgot password
        router.push('/forgot-password');
      }
      setIsLoading(false);
    };
    
    checkSession();
  }, [router]);

  const handleResetPassword = async (formData: FormData) => {
    setError(null);
    setIsSubmitting(true);

    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setIsSubmitting(false);
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      setIsSubmitting(false);
      return;
    }

    const result = await resetPassword(formData);
    
    if (result?.error) {
      setError(result.error);
    } else if (result?.success) {
      setIsSuccess(true);
      // Redirect to login after 3 seconds
      setTimeout(() => {
        router.push("/log-in");
      }, 3000);
    }
    setIsSubmitting(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated && !isLoading) {
    return null; // Will redirect in the useEffect
  }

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
              {isSuccess ? "Password Updated" : "Create New Password"}
            </h1>
            <p className="text-muted-foreground">
              {isSuccess 
                ? "Your password has been successfully updated" 
                : "Please enter your new password"}
            </p>
          </div>

          {isSuccess ? (
            <div className="text-center space-y-6">
              <p className="text-foreground">
                You will be redirected to the login page in a moment.
              </p>
              <div className="mt-6">
                <Link href="/log-in" className="text-[#3788d8] hover:underline">
                  Go to login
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
              <form className="space-y-4" action={handleResetPassword}>
                <div>
                  <Input
                    name="password"
                    type="password"
                    placeholder="New Password"
                    className="border-border rounded-md p-3 h-12 w-full"
                    required
                  />
                </div>

                <div>
                  <Input
                    name="confirmPassword"
                    type="password"
                    placeholder="Confirm New Password"
                    className="border-border rounded-md p-3 h-12 w-full"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-[#3788d8] hover:bg-[#3265b8] text-white font-medium py-3 px-4 rounded-md transition-colors mt-4 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? "Updating..." : "Update Password"}
                </button>
              </form>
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