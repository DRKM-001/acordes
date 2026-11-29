import "./print.css";
import { PrintTrigger } from "@/components/print-trigger";

/** Paper layout: no app chrome, light background, footer with the wordmark on every page. */
export default function PrintLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="print-root">
      <PrintTrigger />
      <div className="print-stack">{children}</div>
    </div>
  );
}
