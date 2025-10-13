"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { Loader2, Save, Lock } from "lucide-react";
import { ProfileLoadingScreen } from "@/components/ui/profile-loading";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import { ChangePasswordDialog } from "./components/ChangePasswordDialog";

interface UserData {
  id?: string;
  first_name: string;
  last_name: string;
  company_name: string;
  phone: string | null;
  email: string;
}

export default function ProfilePage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isNewProfile, setIsNewProfile] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [userData, setUserData] = useState<UserData>({
    first_name: "",
    last_name: "",
    company_name: "",
    phone: "",
    email: "",
  });
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function fetchUserProfile() {
      try {
        // Check authentication first
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          toast({
            title: "Authentication error",
            description: "Please login to view your profile",
            variant: "destructive",
          });
          router.push("/log-in");
          return;
        }

        // Fetch profile data from our API endpoint
        const response = await fetch("/api/profile");
        const data = await response.json();

        if (response.ok) {
          setUserData(data.user);
          setIsNewProfile(data.isNewProfile);
        } else {
          throw new Error(data.error || "Failed to load profile");
        }
      } catch (error: any) {
        console.error("Error in profile page:", error);
        toast({
          title: "Failed to load profile",
          description: error.message || "An unexpected error occurred",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    }

    fetchUserProfile();
  }, [router, supabase]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setUserData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      // Submit data to our API endpoint
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          first_name: userData.first_name,
          last_name: userData.last_name,
          company_name: userData.company_name,
          phone: userData.phone || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile");
      }

      toast({
        title: isNewProfile ? "Profile created" : "Profile updated",
        description: isNewProfile
          ? "Your profile has been successfully created"
          : "Your profile has been successfully updated",
      });

      // If this was a new profile, mark it as existing now
      if (isNewProfile) {
        setIsNewProfile(false);
      }
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast({
        title: "Failed to update profile",
        description: error.message || "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <ProfileLoadingScreen />;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4">
        <div className="max-w-xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary/10 dark:bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4 transition-all duration-300 hover:scale-105">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center shadow-sm">
                <span className="text-primary-foreground font-semibold text-sm">
                  {userData.first_name
                    ? userData.first_name.charAt(0).toUpperCase()
                    : "U"}
                </span>
              </div>
            </div>
            <h1 className="text-2xl font-semibold text-foreground mb-2">
              {isNewProfile ? "Complete Your Profile" : "Profile Settings"}
            </h1>
            <p className="text-muted-foreground text-sm">
              {isNewProfile
                ? "Please provide your details to get started"
                : "Manage your account information"}
            </p>
          </div>

          {/* Form Card */}
          <Card className="border shadow-sm bg-card/80 backdrop-blur-sm transition-all duration-200 hover:shadow-md">
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label
                      htmlFor="first_name"
                      className="text-sm font-medium text-foreground"
                    >
                      First Name
                    </Label>
                    <Input
                      id="first_name"
                      name="first_name"
                      value={userData.first_name}
                      onChange={handleChange}
                      required
                      className="border-border focus:border-primary focus:ring-primary/20 transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label
                      htmlFor="last_name"
                      className="text-sm font-medium text-foreground"
                    >
                      Last Name
                    </Label>
                    <Input
                      id="last_name"
                      name="last_name"
                      value={userData.last_name}
                      onChange={handleChange}
                      required
                      className="border-border focus:border-primary focus:ring-primary/20 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor="email"
                    className="text-sm font-medium text-foreground"
                  >
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={userData.email}
                    disabled
                    className="bg-muted border-border text-muted-foreground"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Email cannot be changed here. Contact support if needed.
                  </p>
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor="company_name"
                    className="text-sm font-medium text-foreground"
                  >
                    Company Name
                  </Label>
                  <Input
                    id="company_name"
                    name="company_name"
                    value={userData.company_name}
                    onChange={handleChange}
                    required
                    className="border-border focus:border-primary focus:ring-primary/20 transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor="phone"
                    className="text-sm font-medium text-foreground"
                  >
                    Phone{" "}
                    <span className="text-muted-foreground font-normal">
                      (Optional)
                    </span>
                  </Label>
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={userData.phone || ""}
                    onChange={handleChange}
                    className="border-border focus:border-primary focus:ring-primary/20 transition-all"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isSaving}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground h-11 font-medium transition-all duration-200 disabled:opacity-50"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {isNewProfile
                        ? "Creating Profile..."
                        : "Saving Changes..."}
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      {isNewProfile ? "Create Profile" : "Save Changes"}
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Security Card */}
          <Card className="border shadow-sm bg-card/80 backdrop-blur-sm transition-all duration-200 hover:shadow-md mt-6">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-primary/10 dark:bg-primary/20">
                  <Lock className="h-4 w-4 text-primary" />
                </div>
                Security
              </CardTitle>
              <CardDescription>
                Manage your password and security settings to keep your account
                safe
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
                <div className="space-y-1">
                  <p className="text-sm font-medium">Password</p>
                  <p className="text-xs text-muted-foreground">
                    Last updated: Recently
                  </p>
                </div>
                <Button
                  onClick={() => setPasswordDialogOpen(true)}
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                >
                  <Lock className="mr-2 h-3 w-3" />
                  Change
                </Button>
              </div>
            </CardContent>
          </Card>

          <ChangePasswordDialog
            open={passwordDialogOpen}
            onOpenChange={setPasswordDialogOpen}
          />
        </div>
      </div>
    </div>
  );
}
