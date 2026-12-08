import { Link } from "react-router-dom";
import { ArrowUpRight, Heart } from "lucide-react";
import { LogoMark } from "./Brand";

const API_DOCS_URL = import.meta.env.VITE_API_DOCS_URL ?? "http://127.0.0.1:8000/docs";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <Link to="/" className="brand brand--footer">
            <LogoMark size={40} />
            <span className="brand__text">
              <span className="brand__kicker">PETIT PLANET FIELD NOTES</span>
              <span className="brand__name">星布谷地 · 万象手账</span>
            </span>
          </Link>
          <p>
            一本由玩家慢慢补完的星布谷地图鉴。
            <br />
            不赶时间，也是一种收集方式。
          </p>
          <span className="site-footer__made">
            <Heart size={13} aria-hidden="true" /> Made by fellow collectors
          </span>
        </div>

        <div className="site-footer__column">
          <h2>万象收藏</h2>
          <Link to="/collection">收藏总览</Link>
          <Link to="/collection/plants">植物</Link>
          <Link to="/collection/creatures">生物</Link>
          <Link to="/collection/dishes">菜肴</Link>
        </div>

        <div className="site-footer__column">
          <h2>关于本站</h2>
          <Link to="/about">关于与资料来源</Link>
          <a href={API_DOCS_URL} target="_blank" rel="noreferrer">
            接口文档 <ArrowUpRight size={13} />
          </a>
          <a href="/api/v1/health" target="_blank" rel="noreferrer">
            服务状态
          </a>
        </div>

        <div className="site-footer__note">
          <span className="stamp">v0.1.0</span>
          <p>
            非官方玩家资料站，与游戏开发 / 发行方无隶属关系。游戏内截图、名称与美术素材版权归原权利方所有，仅用于资料展示与交流。
          </p>
          <p className="site-footer__updated">内容整理至 2026.12.09</p>
        </div>
      </div>
      <div className="site-footer__bottom">
        <span>© 2026 万象手账 · Fan-made wiki</span>
        <span>愿每次打开，都像翻开一页新的田野笔记。</span>
      </div>
    </footer>
  );
}
