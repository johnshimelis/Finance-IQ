"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { createClient } from "@/utils/supabase/client";

interface NetSuiteInstance {
  id: string;
  netsuite_company: string;
  netsuite_role: string;
  netsuite_entity: string;
  created_at: string;
  updated_at: string;
}

interface NetSuiteInstanceContextType {
  instances: NetSuiteInstance[];
  selectedInstance: NetSuiteInstance | null;
  loading: boolean;
  error: string | null;
  hasCheckedInstances: boolean;
  selectInstance: (instance: NetSuiteInstance) => void;
  refreshInstances: () => Promise<void>;
  fetchInstances: () => Promise<void>;
}

const NetSuiteInstanceContext = createContext<
  NetSuiteInstanceContextType | undefined
>(undefined);

interface NetSuiteInstanceProviderProps {
  children: ReactNode;
}

export function NetSuiteInstanceProvider({
  children,
}: NetSuiteInstanceProviderProps) {
  const [instances, setInstances] = useState<NetSuiteInstance[]>([]);
  const [selectedInstance, setSelectedInstance] =
    useState<NetSuiteInstance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasCheckedInstances, setHasCheckedInstances] = useState(false);

  const supabase = createClient();

  const fetchInstances = async () => {
    try {
      setLoading(true);
      setError(null);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setInstances([]);
        setSelectedInstance(null);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("user_netsuite_tokens")
        .select(
          "id, netsuite_company, netsuite_role, netsuite_entity, created_at, updated_at"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (fetchError) {
        console.error("Error fetching NetSuite instances:", fetchError);
        setError("Failed to fetch NetSuite instances");
        return;
      }

      const instanceList = data || [];

      // Add demo instance to the list
      const demoInstance: NetSuiteInstance = {
        id: "demo-instance",
        netsuite_company: "Demo View",
        netsuite_role: "-",
        netsuite_entity: "demo",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const allInstances = [demoInstance, ...instanceList];
      setInstances(allInstances);

      // Auto-select the first instance if none is selected and instances exist
      if (allInstances.length > 0 && !selectedInstance) {
        // Try to restore previously selected instance from localStorage
        const storedInstanceId = localStorage.getItem(
          "selectedNetSuiteInstanceId"
        );
        const storedInstance = allInstances.find(
          (instance) => instance.id === storedInstanceId
        );

        setSelectedInstance(storedInstance || allInstances[0]);
      }

      // Mark that we've checked instances
      setHasCheckedInstances(true);
    } catch (err) {
      console.error("Error in fetchInstances:", err);
      setError("An error occurred while fetching instances");
    } finally {
      setLoading(false);
    }
  };

  const selectInstance = (instance: NetSuiteInstance) => {
    setSelectedInstance(instance);
    // Persist selection to localStorage
    localStorage.setItem("selectedNetSuiteInstanceId", instance.id);

    // Trigger Tables data sync when instance changes (if not demo)
    if (instance.id !== "demo-instance") {
      // Use a small delay to ensure the instance is properly set
      setTimeout(() => {
        // Broadcast instance change event for Tables sync
        if (typeof window !== "undefined" && window.BroadcastChannel) {
          const channel = new BroadcastChannel("netsuite-instance-change");
          channel.postMessage({
            type: "INSTANCE_CHANGED",
            instanceId: instance.id,
            instance: instance,
          });
          channel.close();
        }
      }, 100);
    }
  };

  const refreshInstances = async () => {
    await fetchInstances();
  };

  useEffect(() => {
    fetchInstances();
  }, []);

  // Listen to auth state changes
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        fetchInstances();
      } else if (event === "SIGNED_OUT") {
        setInstances([]);
        setSelectedInstance(null);
        setHasCheckedInstances(false);
        localStorage.removeItem("selectedNetSuiteInstanceId");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const value: NetSuiteInstanceContextType = {
    instances,
    selectedInstance,
    loading,
    error,
    hasCheckedInstances,
    selectInstance,
    refreshInstances,
    fetchInstances,
  };

  return (
    <NetSuiteInstanceContext.Provider value={value}>
      {children}
    </NetSuiteInstanceContext.Provider>
  );
}

export function useNetSuiteInstance() {
  const context = useContext(NetSuiteInstanceContext);
  if (context === undefined) {
    throw new Error(
      "useNetSuiteInstance must be used within a NetSuiteInstanceProvider"
    );
  }
  return context;
}
