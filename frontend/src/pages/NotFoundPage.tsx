import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { LogoMark } from "../components/Brand";
import { useDocumentTitle } from "../lib/hooks";

export function NotFoundPage() {
  useDocumentTitle("页面不存在");

  return (
    <div className="page page--not-found">
      <section className="not-found">
        <span className="not-found__code">404</span>
        <span className="not-found__mark">
          <LogoMark size={56} />
        </span>
        <p className="eyebrow">
          <Compass size={14} />
          A MISSING PAGE
        </p>
        <h1>这一页好像被风吹走了。</h1>
        <p>可能它还没有被收进手账，也可能只是地址写错了一个字。</p>
        <div className="not-found__actions">
          <Link to="/" className="button button--primary">
            回到首页
          </Link>
          <Link to="/collection" className="text-link">
            <ArrowLeft size={15} />
            去万象收藏
          </Link>
        </div>
      </section>
    </div>
  );
}
