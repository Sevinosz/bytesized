import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, RequireAuth } from "./lib/auth";
import Shell from "./components/Shell";
import Home from "./pages/Home";
import Menu from "./pages/Menu";
import Auth from "./pages/Auth";
import Account from "./pages/Account";
import Drill from "./pages/Drill";
import Discuss from "./pages/Discuss";
import Admin from "./pages/Admin";

export default function App() {
  return <BrowserRouter><AuthProvider><Routes>
    <Route path="/drill" element={<Drill />} />
    <Route element={<Shell />}>
      <Route path="/" element={<Home />} />
      <Route path="/menu" element={<Menu />} />
      <Route path="/auth" element={<Auth />} /><Route path="/login" element={<Auth />} /><Route path="/signup" element={<Auth />} />
      <Route path="/account" element={<RequireAuth><Account /></RequireAuth>} />
      <Route path="/discuss" element={<Discuss />} />
      <Route path="/admin" element={<RequireAuth><Admin /></RequireAuth>} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></AuthProvider></BrowserRouter>;
}
