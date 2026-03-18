"use client";

import { useUser } from "@clerk/nextjs";
import Navibar from "@/components/Navibar";
import Spinner from "@/components/Spinner";

type Props = {
  children: React.ReactNode;
};

export default function AppShell({ children }: Props) {
  const { isLoaded, isSignedIn } = useUser();

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-white">
        <Spinner size={36} />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center">
        {children}
      </div>
    );
  }

  return (
    <div className="flex flex-row">
      <div className="h-screen w-1/5 bg-gray-50">
        <Navibar />
      </div>
      <div className="h-screen w-4/5">{children}</div>
    </div>
  );
}
