import { RadarSpinner } from "@/components/ui/radar-spinner";

export default function AuthLoading() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[var(--bg)] text-[var(--text)]">
      <RadarSpinner size="lg" label="Loading" />
    </div>
  );
}
