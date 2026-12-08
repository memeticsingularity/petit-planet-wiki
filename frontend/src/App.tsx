import { Route, Routes, BrowserRouter } from "react-router-dom";
import { SiteHeader } from "./components/SiteHeader";
import { SiteFooter } from "./components/SiteFooter";
import { ScrollToTop } from "./components/ScrollToTop";
import { HomePage } from "./pages/HomePage";
import { CollectionIndexPage } from "./pages/CollectionIndexPage";
import { CategoryPage } from "./pages/CategoryPage";
import { EntryPage } from "./pages/EntryPage";
import { SearchPage } from "./pages/SearchPage";
import { AboutPage } from "./pages/AboutPage";
import { NotFoundPage } from "./pages/NotFoundPage";

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <a className="skip-link" href="#main-content">
        跳到主要内容
      </a>
      <div className="site-shell">
        <SiteHeader />
        <main id="main-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/collection" element={<CollectionIndexPage />} />
            <Route path="/collection/:slug" element={<CategoryPage />} />
            <Route path="/collection/:categorySlug/:entrySlug" element={<EntryPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <SiteFooter />
      </div>
    </BrowserRouter>
  );
}
