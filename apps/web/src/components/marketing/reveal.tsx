/**
 * Section reveal (motion.md, ADR-0009). Pure CSS: the `am-reveal` class runs a scroll-driven
 * animation (`animation-timeline: view()`) only where the browser supports it and the user has not asked
 * for reduced motion. Everywhere else, and with JavaScript off, the element is simply in its final pose.
 * The animation is tied to scroll position, so an element that a fast scroll skips is already complete:
 * there is no observer, no timer and no hidden state to get stuck in (G-XB-01).
 */
export function Reveal({
  children,
  className = "",
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "section" | "li" | "article";
}) {
  return <Tag className={`am-reveal ${className}`}>{children}</Tag>;
}
