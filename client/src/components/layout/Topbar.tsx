import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, Menu } from "lucide-react";
import { cn } from "../../lib/utils";
import { navigation } from "./navigation";

const notifications = [
  { id: "n1", title: "3 interviews scheduled today", meta: "20 minutes ago" },
  { id: "n2", title: "Screening finished for Data Analyst", meta: "1 hour ago" },
  { id: "n3", title: "Sofia Rossi received an offer", meta: "Yesterday" },
];

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const location = useLocation();
  const currentSection =
    navigation.find((item) => item.to === location.pathname)?.label ?? "Dashboard";

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notificationsOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [notificationsOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
            Workspace
          </p>
          <p className="truncate text-sm font-semibold text-slate-900">{currentSection}</p>
        </div>

        <div className="relative" ref={panelRef}>
          <button
            type="button"
            onClick={() => setNotificationsOpen((open) => !open)}
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <Bell className="h-5 w-5" />
            {hasUnread ? (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-brand-600 ring-2 ring-white" />
            ) : null}
          </button>

          {notificationsOpen ? (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <p className="text-sm font-semibold text-slate-900">Notifications</p>
                <button
                  type="button"
                  onClick={() => setHasUnread(false)}
                  className="text-xs font-medium text-brand-600 hover:text-brand-700"
                >
                  Mark all as read
                </button>
              </div>
              <ul className="divide-y divide-slate-100">
                {notifications.map((item) => (
                  <li key={item.id} className="px-4 py-3">
                    <p className="text-sm text-slate-700">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{item.meta}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <Link
          to="/settings"
          className={cn(
            "flex items-center gap-2.5 rounded-lg border border-slate-200 py-1.5 pr-3 pl-1.5 transition-colors hover:bg-slate-50",
          )}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
            AO
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block text-xs font-semibold text-slate-900">Alex Osei</span>
            <span className="block text-[11px] text-slate-500">Talent Lead</span>
          </span>
        </Link>
      </div>
    </header>
  );
}
