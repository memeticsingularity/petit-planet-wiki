import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Compass } from "lucide-react";
import { LogoMark, Sparkle } from "../components/Brand";
import { useDocumentTitle } from "../lib/hooks";

const API_DOCS_URL = import.meta.env.VITE_API_DOCS_URL ?? "http://127.0.0.1:8000/docs";

export function AboutPage() {
  useDocumentTitle("关于与资料来源");

  return (
    <div className="page page--about">
      <section className="about-hero">
        <span className="about-hero__mark">
          <LogoMark size={64} />
        </span>
        <p className="eyebrow">
          <Compass size={14} />
          ABOUT THIS FIELD GUIDE
        </p>
        <h1>写给慢慢收集的人。</h1>
        <p>
          万象手账是一个非官方的《星布谷地》玩家 Wiki。
          它不是一本“攻略速查”，而更像桌边摊开的手账：
          看到什么，先记下来；还没弄清楚的，就诚实地留白。
        </p>
      </section>

      <div className="about-grid">
        <section className="about-card">
          <span className="about-card__index">01</span>
          <h2>我们记录什么</h2>
          <p>
            首个板块是「万象收藏」，目前开放植物、生物与菜肴三本分册。
            数据按“分类 → 章节 → 分组 → 条目”组织，尽量保留游戏内图鉴的层级与筛选方式。
          </p>
          <p>
            家具、服饰与杂物先展示入口和官方图鉴总数，等资料足够时再开放，
            不用空白条目占位。
          </p>
        </section>

        <section className="about-card">
          <span className="about-card__index">02</span>
          <h2>为什么有「待补」</h2>
          <p>
            条目图片和名称可以确认，但成熟周期、出没条件、配方等数值需要逐项校对。
            在确认之前，我们会标上「资料待补」，而不是从其他版本或相似条目推测。
          </p>
          <p>
            这是为了让你看到的每一个数字，都能在游戏里找到对应的一页。
          </p>
        </section>

        <section className="about-card">
          <span className="about-card__index">03</span>
          <h2>资料来源</h2>
          <p>
            首批内容与条目图片来自玩家提供的游戏内图鉴截图，
            覆盖植物、生物、菜肴及番茄、步甲虫的详情页。条目详情会保留来源与校对状态。
          </p>
          <p>
            游戏更新后，总数与条目可能发生变化；若发现错漏，欢迎在项目仓库提交 issue。
          </p>
        </section>

        <section className="about-card">
          <span className="about-card__index">04</span>
          <h2>技术与数据</h2>
          <p>
            站点采用前后端分离结构：React + TypeScript + Vite，后端为
            FastAPI + SQLAlchemy + SQLite。内容源是一份可 review 的 JSON，
            图片使用 Git LFS 管理。
          </p>
          <a className="text-link" href={API_DOCS_URL} target="_blank" rel="noreferrer">
            查看接口文档
            <ArrowUpRight size={15} />
          </a>
        </section>
      </div>

      <section className="about-disclaimer">
        <Sparkle size={20} />
        <div>
          <h2>版权与免责声明</h2>
          <p>
            本站为非官方玩家资料站，与《星布谷地》的开发 / 发行方无隶属关系。
            游戏内截图、名称、图标与美术素材版权归原权利方所有，仅用于资料展示与交流。
            如权利方认为某处使用不当，请联系我们处理。
          </p>
        </div>
      </section>

      <div className="about-back">
        <Link to="/collection" className="button button--primary">
          <ArrowLeft size={16} />
          去翻万象收藏
        </Link>
      </div>
    </div>
  );
}
