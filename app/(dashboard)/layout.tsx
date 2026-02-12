import { UserButton } from "@clerk/nextjs";
import { Sidebar } from "@/components/sidebar";
import { UserInitializer } from "@/components/user-initializer";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <UserInitializer>
      <div className="min-h-screen bg-slate-50 flex">
        <Sidebar />
        <div className="flex-1 flex flex-col">
          <header className="bg-white border-b h-16 flex items-center justify-between px-6">
            <h1 className="text-lg font-semibold text-slate-900">CarbonComply</h1>
            <UserButton />
          </header>
          <main className="flex-1 p-6 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </UserInitializer>
  );
}
