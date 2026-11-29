import { Container } from "@/components/container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createSetlist } from "@/app/(app)/setlists/actions";

export const metadata = { title: "New set list" };

export default async function NewSetlistPage({ searchParams }: PageProps<"/setlists/new">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  return (
    <Container>
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">New set list</h1>
      <form action={createSetlist} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" required placeholder="Friday cell group" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="event_date">Date</Label>
          <Input id="event_date" name="event_date" type="date" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="notes">Notes</Label>
          <Textarea id="notes" name="notes" rows={3} />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit">Create set list</Button>
      </form>
    </div>
    </Container>
  );
}
