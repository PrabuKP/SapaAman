import { useEffect, useState } from "react";
import MainAppView from "./components/MainAppView";
import LihatLokasiView from "./components/LihatLokasiView";

export default function App() {
  const [shareId, setShareId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") || params.get("shareId");
    if (id) {
      setShareId(id);
    }
  }, []);

  if (shareId) {
    return <LihatLokasiView shareId={shareId} />;
  }

  return <MainAppView />;
}

