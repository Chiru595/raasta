import Brand from "@/components/Brand";
import OwnerWizard from "@/components/owner/OwnerWizard";

export const metadata = { title: "Set up your Raasta" };

export default function NewOwnerPage() {
  return (
    <div className="mx-auto max-w-md px-4 pb-16">
      <header className="flex h-16 items-center justify-between">
        <Brand />
        <span className="text-sm text-muted">Setup</span>
      </header>
      <OwnerWizard />
    </div>
  );
}
