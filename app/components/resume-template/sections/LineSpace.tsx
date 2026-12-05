import { View } from "@react-pdf/renderer";

// Blank lines after a block. react-pdf reflows what follows, onto the next page if needed.
function LineSpace({ config, id }: { config: any; id: string }) {
  const count = config?.lineSpaces?.[id] ?? 0;
  if (count <= 0) return null;
  const lineHeight = (config?.fontSizeBase ?? 11.5) * (config?.lineHeightBase ?? 1.3);
  return <View style={{ height: count * lineHeight }} />;
}

export default LineSpace;
