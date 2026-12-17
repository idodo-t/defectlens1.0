import type { ButtonHTMLAttributes, ComponentType, CSSProperties, HTMLAttributes, ReactNode } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import type { LinkProps } from "next/link";

export function Card({ children, className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`card ${className}`} {...props}>{children}</div>;
}

export function Button({ children, className = "", variant = "primary", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>;
}

export function LinkButton({ href, children, className = "", variant = "primary", style, ...props }: LinkProps & { children: ReactNode; className?: string; variant?: "primary" | "secondary" | "ghost" | "danger"; style?: CSSProperties }) {
  return <Link href={href} className={`button button-${variant} ${className}`} style={style} {...props}>{children}</Link>;
}

export function PageIntro({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <motion.div className="page-intro" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }}><div><div className="eyebrow">{eyebrow || "QUALITY INTELLIGENCE"}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action && <div className="intro-action">{action}</div>}</motion.div>;
}

export function SectionHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>;
}

export function StatusBadge({ children, tone = "green" }: { children: ReactNode; tone?: "green" | "red" | "amber" | "neutral" }) {
  return <span className={`status-badge tone-${tone}`}><i />{children}</span>;
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: ComponentType<{ size?: number }>; title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-icon"><Icon size={20} /></div><h3>{title}</h3><p>{description}</p>{action}</div>;
}
