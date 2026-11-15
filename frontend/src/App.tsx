import { useEffect } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import { initAds } from "./native/ads";
import HomePage from "./pages/Home";
import PlayPage from "./pages/Play";
import { AircraftPage, LocationPage, ScoresPage, ChallengesPage, SettingsPage, AboutPage } from "./pages/Menus";

export default function App() {
  useEffect(() => { void initAds(); }, []);
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/play" element={<PlayPage />} />
        <Route path="/aircraft" element={<AircraftPage />} />
        <Route path="/location" element={<LocationPage />} />
        <Route path="/challenges" element={<ChallengesPage />} />
        <Route path="/scores" element={<ScoresPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
      <Toaster position="top-center" />
    </BrowserRouter>
  );
}
