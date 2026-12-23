import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import AboutPage from "./pages/AboutPage";
import ArcadeGamePage from "./pages/ArcadeGamePage";
import ArcadePage from "./pages/ArcadePage";
import AuthPage from "./pages/AuthPage";
import BrowsePage from "./pages/BrowsePage";
import GamePage from "./pages/GamePage";
import GuessPage from "./pages/GuessPage";
import HomePage from "./pages/HomePage";
import LibraryPage from "./pages/LibraryPage";
import NotFoundPage from "./pages/NotFoundPage";

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/browse" element={<BrowsePage />} />
        <Route path="/arcade" element={<ArcadePage />} />
        <Route path="/arcade/:slug" element={<ArcadeGamePage />} />
        <Route path="/guess" element={<GuessPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/games/:id" element={<GamePage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
