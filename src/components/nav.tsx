"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { LineChart, Settings, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useState } from "react";

export default function Nav() {
  const pathname = usePathname();
  const [isClosed, setIsClosed] = useState(true);

  const links = [
    { href: "/dashboard", label: "Dashboard", icon: LineChart },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  function toggleNavbar() {
    setIsClosed((prev) => !prev);
  }

  return (
    <header
      className={cn(
        "sticky sm:fixed top-0 sm:h-screen w-48 z-10 border-b sm:border-r border-border bg-background/95 backdrop-blur transition-all",
        isClosed && "sm:w-16",
      )}
    >
      <div className="container sm:px-0  sm:pt-2 flex h-14 sm:h-full sm:flex-col items-center sm:w-full justify-between">
        <div className="flex sm:flex-col items-center sm:w-full gap-6">
          <span className="flex items-center  border-b-2 gap-2 p-2 font-semibold">
            <LineChart
              className="h-5 w-5 text-primary cursor-pointer"
              onClick={toggleNavbar}
            />
            {!isClosed && "Nifty OI Dashboard"}
          </span>
          <nav className="flex sm:w-full sm:flex-col items-center gap-1">
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                  pathname === href && "bg-secondary text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {!isClosed && label}
              </Link>
            ))}
          </nav>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          <LogOut className="mr-1.5 h-4 w-4" />
          {!isClosed && "Sign out"}
        </Button>
      </div>
    </header>
  );
}
