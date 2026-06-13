import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Overview from "./pages/Overview";
import Transactions from "./pages/Transactions";
import Mandates from "./pages/Mandates";
import Agents from "./pages/Agents";
import Settings from "./pages/Settings";
import Setup from "./pages/Setup";

export default function App() {
  return (
    <Routes>
      <Route path="setup" element={<Setup />} />
      <Route element={<Layout />}>
        <Route index element={<Overview />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="mandates" element={<Mandates />} />
        <Route path="agents" element={<Agents />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
