import { useEffect } from "react";
import { useSandpack } from "@codesandbox/sandpack-react";

export default function SandpackErrorMonitor({ onErrorChange }) {
  const { sandpack } = useSandpack();

  useEffect(() => {
    const message = sandpack.error?.message || "";
    const isNetworkError =
      message.includes("Failed to fetch") ||
      message.includes("col.csbops.io") ||
      message.includes("ERR_CONNECTION_TIMED_OUT") ||
      message.includes("net::ERR");

    onErrorChange(!isNetworkError);
  }, [onErrorChange, sandpack.error]);

  return null;
}
