"use client"

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/utils/supabase/client";

interface AuthCodeHandlerProps {
  setIsProcessing: (isProcessing: boolean) => void;  
}

export default function AuthCodeHandler({ setIsProcessing }: AuthCodeHandlerProps) {
  const router = useRouter();   
  const searchParams = useSearchParams();
  const code = searchParams.get("code");

  useEffect(() => {   
    const handleAuthCode = async () => {
      if (code) {
        setIsProcessing(true);
        const supabase = createClient();
        
        // Exchange the code for a session
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        
        if (error) {
          console.error("Error exchanging code for session:", error);
          router.push("/error");
        } else {
          // Successfully authenticated, redirect to dashboard
          router.push("/dashboard");
        }
      }
    };

    if (code) {
      handleAuthCode();
    }
  }, [code, router, setIsProcessing]);

  // This component doesn't render anything visible
  return null;
} 