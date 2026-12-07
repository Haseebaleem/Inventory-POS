import { NavLink } from "react-router";
import { Badge } from "@/components/ui/badge";
import { navFor } from "@/constants/navigation";
import type { Role } from "@/store/auth.store";
import { cn } from "@/utils/cn";

/** The grouped menu, used in the desktop sidebar and the phone drawer. */
export function SidebarNav({ role, unread, onNavigate }: { role: Role; unread?: number; onNavigate?: () => void }) {
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4 scroll-thin" aria-label="Main">
      {navFor(role).map((section) => (
        <div key={section.heading}>
          <h3 className="px-2.5 pb-1.5 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground/80 uppercase">{section.heading}</h3>
          <ul className="space-y-0.5">
            {section.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={onNavigate}
                  data-tour={item.tour}
                  className={({ isActive }) =>
                    cn(
                      "group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                      isActive ? "bg-sidebar-accent text-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-foreground",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className={cn("absolute inset-y-1.5 left-0 w-0.5 rounded-full", isActive ? "bg-primary" : "bg-transparent")} />
                      <item.icon className={cn("size-4", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                      <span className="flex-1">{item.label}</span>
                      {item.to === "/app/inbox" && !!unread && <Badge tone="primary" className="num">{unread}</Badge>}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
