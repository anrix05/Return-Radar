import { RadarSpinner } from "@/components/ui/radar-spinner";

export default function AppLoading() {
  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center bg-[var(--bg)] text-[var(--text)]">
      <RadarSpinner size="lg" label="Loading" />
    </div>
  );
}
