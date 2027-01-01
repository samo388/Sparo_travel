import { Skeleton } from "@sparo/ui/components/travel";

export default function Loading() {
  return <div className="wrap space-y-6 py-12"><Skeleton className="h-80" /><Skeleton className="h-32" /></div>;
}
