import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, Search, X } from "lucide-react";
import { LogoMark } from "./Brand";
import { SearchDialog } from "./SearchDialog";

const NAV_ITEMS = [
  { label: "首页", to: "/", end: true },
  { label: "万象收藏", to: "/collection", end: true },
  { label: "植物", to: "/collection/plants" },
  { label: "生物", to: "/collection/creatures" },
  { label: "菜肴", to: "/collection/dishes" },
];

export function SiteHeader() {
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  return (
    <>
      <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
        <div className="site-header__inner">
          <Link to="/" className="brand" aria-label="星布谷地万象手账首页">
            <LogoMark />
            <span className="brand__text">
              <span className="brand__kicker">PETIT PLANET FIELD NOTES</span>
              <span className="brand__name">星布谷地 · 万象手账</span>
            </span>
          </Link>

          <nav
            id="site-navigation"
            className={`site-nav ${menuOpen ? "is-open" : ""}`}
            aria-label="主导航"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => (isActive ? "is-active" : undefined)}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
            <button
              type="button"
              className="site-nav__search-mobile"
              onClick={() => {
                setMenuOpen(false);
                setSearchOpen(true);
              }}
            >
              <Search size={17} />
              搜索整本图鉴
            </button>
          </nav>

          <div className="site-header__actions">
            <button
              type="button"
              className="search-trigger"
              onClick={() => setSearchOpen(true)}
              aria-label="搜索图鉴，快捷键 Ctrl K"
            >
              <Search size={17} aria-hidden="true" />
              <span>搜索图鉴</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              type="button"
              className="icon-button menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="site-navigation"
              aria-label={menuOpen ? "收起菜单" : "打开菜单"}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
