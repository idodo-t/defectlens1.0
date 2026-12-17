"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Activity, ArrowUpRight, BarChart3, Boxes, ChevronDown, CircleHelp, Clock3, Command, LayoutDashboard, Menu, Settings2, ShieldCheck, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { WelcomeScreen } from "@/components/welcome-screen";

const navigation = [
  { label: "Vue d’ensemble", href: "/", icon: LayoutDashboard },
  { label: "Nouvelle inspection", href: "/inspection", icon: Sparkles },
  { label: "Historique", href: "/history", icon: Clock3 },
  { label: "Analyses", href: "/analytics", icon: BarChart3 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [gate, setGate] = useState<"checking" | "welcome" | "app">(() => pathname === "/" ? "checking" : "app");
  const enteredThisRuntime = useRef(false);
  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (enteredThisRuntime.current) {
      setGate("app");
      return;
    }
    let alreadySeen = false;
    try { alreadySeen = window.sessionStorage.getItem("dl_welcome_seen") === "1"; } catch { /* Storage may be unavailable in private browsing. */ }
    if (alreadySeen) {
      enteredThisRuntime.current = true;
      setGate("app");
    } else if (pathname !== "/") {
      // Deep links must open their requested page directly, without a welcome redirect.
      try { window.sessionStorage.setItem("dl_welcome_seen", "1"); } catch { /* Keep this visit usable when storage is unavailable. */ }
      enteredThisRuntime.current = true;
      setGate("app");
    } else {
      setGate("welcome");
    }
  }, [pathname]);

  function enterApplication() {
    try { window.sessionStorage.setItem("dl_welcome_seen", "1"); } catch { /* The app remains usable if session storage is blocked. */ }
    enteredThisRuntime.current = true;
    setGate("app");
  }

  if (gate === "checking") return <div className="welcome-check" aria-label="Chargement de DefectLens" />;
  if (gate === "welcome") return <WelcomeScreen onEnter={enterApplication} />;

  const navContent = (
    <>
      <Link href="/" className="brand-lockup"><span className="brand-symbol"><Boxes size={19} strokeWidth={2.2} /></span><span>Defect<span>Lens</span><small>INDUSTRIAL INTELLIGENCE</small></span></Link>
      <div className="workspace-switch"><div className="workspace-avatar">D</div><div className="workspace-copy"><strong>Espace local</strong><span>Session navigateur</span></div><ChevronDown size={15} className="workspace-chevron" /></div>
      <div className="nav-group-title">WORKSPACE</div>
      <nav className="side-nav" aria-label="Navigation principale">
        {navigation.map(({ label, href, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return <Link href={href} key={href} className={`nav-link ${active ? "active" : ""}`} aria-current={active ? "page" : undefined}><Icon size={17} strokeWidth={1.9} /><span>{label}</span>{href === "/inspection" && <span className="nav-shortcut">⌘ I</span>}</Link>;
        })}
      </nav>
      <div className="nav-group-title nav-group-spaced">SYSTEM</div>
      <nav className="side-nav"><Link href="/settings" className={`nav-link ${pathname.startsWith("/settings") ? "active" : ""}`}><Settings2 size={17} /><span>Paramètres</span></Link><a href="mailto:support@defectlens.local" className="nav-link"><CircleHelp size={17} /><span>Centre d’aide</span><ArrowUpRight size={13} className="nav-external" /></a></nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-status"><div className="status-mark"><ShieldCheck size={17} /></div><div><strong>API via proxy</strong><span>Configuration côté serveur</span></div><span className="status-online" /></div>
      <button className="profile-row" type="button"><div className="profile-avatar">DL</div><div className="profile-copy"><strong>Session locale</strong><span>Navigateur actuel</span></div><ChevronDown size={15} /></button>
    </>
  );

  return <div className="app-frame">
    <aside className="desktop-sidebar">{navContent}</aside>
    <AnimatePresence>{menuOpen && <><motion.button className="mobile-scrim" aria-label="Fermer le menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenuOpen(false)} /><motion.aside className="mobile-sidebar" initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: "spring", damping: 28, stiffness: 260 }}>{navContent}<button className="mobile-close" onClick={() => setMenuOpen(false)} aria-label="Fermer"><X size={18} /></button></motion.aside></>}</AnimatePresence>
    <div className="main-frame">
      <header className="topbar"><button className="mobile-menu-button" onClick={() => setMenuOpen(true)} aria-label="Ouvrir le menu"><Menu size={20} /></button><div className="breadcrumbs"><span>DefectLens</span><span className="crumb-slash">/</span><span className="crumb-current">{navigation.find((item) => item.href !== "/" && pathname.startsWith(item.href))?.label || (pathname.startsWith("/results") ? "Résultat" : pathname.startsWith("/settings") ? "Paramètres" : "Vue d’ensemble")}</span></div><div className="topbar-actions"><span className="environment-pill"><span /> Environnement local</span><div className="topbar-divider" /><button className="command-button" type="button" aria-label="Raccourcis clavier"><Command size={14} /><span>K</span></button><button className="icon-button" aria-label="Activité"><Activity size={17} /><i /></button><div className="topbar-avatar">DL</div></div></header>
      <main className="page-content" key={pathname}>{children}</main>
      <footer className="app-footer"><span>DEFECTLENS 1.0</span><span>Les inspections sont stockées localement sur cet appareil.</span></footer>
    </div>
  </div>;
}
