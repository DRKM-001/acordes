// Play mode: no site header, the bar lives at the bottom of the screen.
export default function PlayLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="flex min-h-screen flex-col">{children}</div>;
}
