import Playground from "@/components/playground";
import { loadComponents } from "@/lib/loader";

export default async function Page() {
  const files = await loadComponents();

  return <Playground initialFiles={files} />;
}
