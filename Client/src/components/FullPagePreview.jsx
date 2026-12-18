import { useMemo, useState } from "react";
import {
  SandpackLayout,
  SandpackPreview,
  SandpackProvider,
} from "@codesandbox/sandpack-react";
import { detectDependencies } from "../utils/sandpackUtils";
import SandpackErrorMonitor from "./SandpackErrorMonitor";

function toSandpackFiles(files) {
  return Object.fromEntries(
    Object.entries(files || {}).map(([path, value]) => [
      path,
      { code: typeof value === "string" ? value : value?.content || "" },
    ]),
  );
}

export default function FullPagePreview({ files, embedded = false }) {
  const [showErrorOverlay, setShowErrorOverlay] = useState(true);
  const sandpackFiles = useMemo(() => toSandpackFiles(files), [files]);
  const dependencies = useMemo(() => detectDependencies(files), [files]);

  return (
    <main className={`${embedded ? "h-full w-full" : "h-screen w-screen"} overflow-hidden bg-white`}>
      <SandpackProvider
        template="react"
        files={sandpackFiles}
        customSetup={{ dependencies }}
        options={{
          externalResources: [
            "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.3.1/css/all.min.css",
          ],
        }}
      >
        <SandpackErrorMonitor onErrorChange={setShowErrorOverlay} />
        <SandpackLayout className="h-full w-full border-none bg-transparent">
          <SandpackPreview
            className="h-full w-full"
            showNavigator={false}
            showRefreshButton={false}
            showOpenInCodeSandbox={false}
            showSandpackErrorOverlay={showErrorOverlay}
          />
        </SandpackLayout>
      </SandpackProvider>
    </main>
  );
}
