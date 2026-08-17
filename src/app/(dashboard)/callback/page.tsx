"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";

export default function CallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === "loading") return; // still checking session

    const code = searchParams.get("auth_code");

    async function verifyCode() {
      if (!session?.user) {
        router.replace("/login");
        return;
      }

      if (!code) {
        router.replace("/settings");
        return;
      }

      try {
        // Call your backend API to verify the code for this user
        const res = await fetch("/api/token/generate", {
          method: "POST",
          body: JSON.stringify({ code }),
        });
        const data = await res.json();

        if (data.success) {
          router.replace("/dashboard");
        } else {
          router.replace("/settings");
        }
      } catch (err) {
        console.error("Code verification failed:", err);
        router.replace("/settings");
      }
    }

    verifyCode();

    return () => {};
  }, [status, session, searchParams, router]);

  return (
    <div className="flex items-center justify-center h-screen">
      <p>Verifying your account, please wait...</p>
    </div>
  );
}
