"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSettings } from "./app-shell";
const items=[{href:"/",icon:"⌂",key:"home"},{href:"/events/new",icon:"⊕",key:"newEvent"},{href:"/players",icon:"▦",key:"players"},{href:"/settings",icon:"⚙",key:"settings"}] as const;
export function BottomNav(){const pathname=usePathname();const {t,hasUnreadUpdates}=useSettings();return <nav className="bottom-nav" aria-label="Primary navigation">{items.map(item=>{const active=item.href==="/"?(pathname==="/"||(/^\/events\/[^/]+(?:\/edit|\/respond)?$/.test(pathname))):pathname.startsWith(item.href);return <Link href={item.href} key={item.href} className={active?"active":""}><span className="nav-icon" aria-hidden>{item.icon}{item.key==="settings"&&hasUnreadUpdates&&<i className="unread-dot"/>}</span><small>{t(item.key)}</small></Link>;})}</nav>}
