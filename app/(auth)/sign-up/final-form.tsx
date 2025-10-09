"use client";
import Image from "next/image";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import TestimonialBubble from "@/components/TestimonialBubble";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function FinalForm({
  initialEmail = null,
}: {
  initialEmail?: string | null;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!termsAccepted) {
      setError("You must accept the terms of service to continue");
      return;
    }

    if (!firstName || !lastName || !companyName) {
      setError("Please fill in all required fields");
      return;
    }

    setIsSubmitting(true);

    try {
      // Use our API endpoint to update the user data
      const response = await fetch("/api/user-data", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName,
          lastName,
          companyName,
          phone,
          referralCode,
          termsAccepted,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile");
      }

      // Redirect to dashboard on success
      // Check if there's a stored redirect path from before login
      const storedRedirect = localStorage.getItem("redirectAfterLogin");

      if (storedRedirect) {
        // Clear the stored redirect and go to the intended destination
        localStorage.removeItem("redirectAfterLogin");
        router.push(storedRedirect);
      } else {
        // No stored redirect, go to post-onboarding as usual
        router.push("/post-onboarding");
      }
    } catch (err: any) {
      setError(err.message || "Failed to update profile. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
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
              Complete Your Profile
            </h1>
            <p className="text-muted-foreground">
              Set up your account to start your 14-day trial
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            {initialEmail && (
              <div className="mb-4">
                <p className="text-muted-foreground">
                  Email: <span className="font-medium">{initialEmail}</span>
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                type="text"
                placeholder="First Name *"
                className="border-border rounded-md p-3 h-12"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                disabled={isSubmitting}
                required
              />
              <Input
                type="text"
                placeholder="Last Name *"
                className="border-border rounded-md p-3 h-12"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>

            <Input
              type="text"
              placeholder="Company Name *"
              className="border-border rounded-md p-3 h-12 w-full"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              disabled={isSubmitting}
              required
            />

            <Input
              type="tel"
              placeholder="Phone"
              className="border-border rounded-md p-3 h-12 w-full"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={isSubmitting}
            />

            <Input
              type="text"
              placeholder="Referral Code (Optional)"
              className="border-border rounded-md p-3 h-12 w-full"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value)}
              disabled={isSubmitting}
            />

            <div className="flex items-center space-x-2 mt-4">
              <Checkbox
                id="terms"
                className="rounded-sm data-[state=checked]:bg-[#3788d8] data-[state=checked]:border-[#3788d8]"
                checked={termsAccepted}
                onCheckedChange={(checked) =>
                  setTermsAccepted(checked === true)
                }
                disabled={isSubmitting}
                required
              />
              <label
                htmlFor="terms"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                I agree to the{" "}
                <Link
                  href="#"
                  className={`text-[#3788d8] ${
                    isSubmitting
                      ? "pointer-events-none opacity-50"
                      : "hover:underline"
                  }`}
                >
                  Terms of service
                </Link>{" "}
                and{" "}
                <Link
                  href="#"
                  className={`text-[#3788d8] ${
                    isSubmitting
                      ? "pointer-events-none opacity-50"
                      : "hover:underline"
                  }`}
                >
                  Privacy policy
                </Link>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#3788d8] hover:bg-[#3265b8] text-white font-medium py-3 px-4 rounded-md transition-colors mt-4 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSubmitting ? "Setting up your account..." : "Complete Setup"}
            </button>
          </form>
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
            className="absolute top-[400px] left-[210px]"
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
          <TestimonialBubble
            text="The insights you instantly gain are priceless"
            author="Dwad Lane"
            className="absolute top-[340px] right-[60px]"
          />
        </div>
      </div>
    </div>
  );
}
