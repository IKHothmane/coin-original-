import { Frame } from "@/components/homepage";
import { SizeGuide } from "@/components/size-guide";
export default function Guide() {
  return (
    <Frame title="Guide des tailles" back="/categories">
      <SizeGuide />
    </Frame>
  );
}
