import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Compass,
  Leaf,
  Sparkles,
} from "lucide-react";
import { CategoryCard } from "../components/CategoryCard";
import { CategoryIcon } from "../components/CategoryIcon";
import { SectionHeading } from "../components/SectionHeading";
import { Sparkle } from "../components/Brand";
import { ErrorState } from "../components/States";
import { useApiResource } from "../lib/useApiResource";
import { useDocumentTitle } from "../lib/hooks";
import { api } from "../lib/api";
import { formatNumber } from "../lib/format";

export function HomePage() {
  useDocumentTitle();
  const { data, error, loading, reload } = useApiResource(
    (signal) => api.collections(signal),
    [],
  );

  const published = data?.categories.filter((category) => category.status === "published") ?? [];
  const planned = data?.categories.filter((category) => category.status === "planned") ?? [];
  const meta = data?.meta;
  const plants = data?.categories.find((category) => category.slug === "plants");
  const creatures = data?.categories.find((category) => category.slug === "creatures");
  const dishes = data?.categories.find((category) => category.slug === "dishes");

  return (
    <div className="page home-page">
      <section className="hero">
        <div className="hero__copy">
          <p className="eyebrow hero__eyebrow">
            <Sparkle size={14} />
            A COZY FIELD GUIDE
            <span className="hero__eyebrow-sep" />
            首批开放
          </p>
          <h1>
            把星布谷地的
            <br />
            <span className="ink-accent">每一次遇见</span>，
            <br />
            收进手账。
          </h1>
          <p className="hero__lead">
            鱼群游过浅滩，番茄在田垄里慢慢变红。
            <br className="desktop-only" />
            这里是一本由玩家整理的万象收藏图鉴，
            <br className="desktop-only" />
            记录植物、生物与菜肴，也记录我们舍不得错过的日常。
          </p>
          <div className="hero__actions">
            <Link to="/collection" className="button button--primary">
              翻开万象收藏
              <ArrowRight size={17} />
            </Link>
            <Link to="/collection/creatures" className="text-link">
              先去看看小邻居
              <ArrowUpRight size={15} />
            </Link>
          </div>

          <dl className="hero__stats">
            <div>
              <dt>已收录</dt>
              <dd>{meta ? formatNumber(meta.entry_count) : "—"}</dd>
              <span>条图鉴</span>
            </div>
            <div>
              <dt>首批专题</dt>
              <dd>{meta ? meta.published_category_count : "—"}</dd>
              <span>本分册</span>
            </div>
            <div>
              <dt>筹备中</dt>
              <dd>{meta ? meta.category_count - meta.published_category_count : "—"}</dd>
              <span>个分类</span>
            </div>
          </dl>
        </div>

        <div className="hero__visual">
          <span className="hero__sun" aria-hidden="true" />
          <span className="hero__dotted" aria-hidden="true" />
          <figure className="hero__frame">
            <span className="hero__tape" aria-hidden="true">
              FIELD NOTE · 01
            </span>
            <img
              src="/images/hero-collection.png"
              alt="星布谷地万象收藏桌面，摆满植物、鱼类、菜肴与收藏品"
              fetchPriority="high"
            />
            <figcaption>
              <span>
                <BookOpen size={16} />
                万象收藏
              </span>
              <small>一页一页，把星球收进口袋。</small>
            </figcaption>
          </figure>

          <div className="hero-float hero-float--plant">
            <span className="hero-float__icon">
              <CategoryIcon name="sprout" size={19} />
            </span>
            <span>
              <b>植物</b>
              <small>{plants ? `${plants.entry_count} 条记录` : "正在翻页…"}</small>
            </span>
          </div>
          <div className="hero-float hero-float--creature">
            <span className="hero-float__icon">
              <CategoryIcon name="bug" size={19} />
            </span>
            <span>
              <b>生物</b>
              <small>{creatures ? `${creatures.entry_count} 条记录` : "正在翻页…"}</small>
            </span>
          </div>
          <div className="hero-float hero-float--dish">
            <span className="hero-float__icon">
              <CategoryIcon name="bowl" size={19} />
            </span>
            <span>
              <b>菜肴</b>
              <small>{dishes ? `${dishes.entry_count} 道菜谱` : "正在翻页…"}</small>
            </span>
          </div>
          <Sparkle className="hero__sparkle hero__sparkle--one" size={23} />
          <Sparkle className="hero__sparkle hero__sparkle--two" size={15} />
        </div>
      </section>

      <section className="home-section">
        <SectionHeading
          eyebrow="FIRST THREE BOOKS"
          title="从这三本分册开始"
          description="每个分类都按游戏内的章节与分组整理，先收录已经确认的条目，再慢慢补齐未知。"
          action={
            <Link to="/collection" className="text-link">
              查看全部分类
              <ArrowUpRight size={15} />
            </Link>
          }
        />

        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : (
          <div className="category-grid">
            {loading
              ? Array.from({ length: 3 }, (_, index) => (
                  <div className="category-card category-card--skeleton" key={index}>
                    <span className="skeleton skeleton--line" />
                    <span className="skeleton skeleton--title" />
                    <span className="skeleton skeleton--block" />
                  </div>
                ))
              : published.map((category, index) => (
                  <CategoryCard category={category} index={index} key={category.slug} />
                ))}
          </div>
        )}
      </section>

      <section className="home-journal">
        <div className="home-journal__copy">
          <p className="eyebrow">
            <Leaf size={14} />
            ABOUT THIS BOOK
          </p>
          <h2>一本还在生长的手账</h2>
          <p>
            我们不想用猜测填满空格。已确认的名称、外观和游戏内数值会完整记录；
            暂时没有资料的条目，会诚实地标上一枚「待补」。
          </p>
          <div className="home-journal__links">
            <Link to="/about" className="text-link">
              关于资料来源
              <ArrowUpRight size={15} />
            </Link>
            <span className="home-journal__dot" />
            <span>内容整理至 {meta?.content_updated_at?.replaceAll("-", ".") ?? "2026.12.09"}</span>
          </div>
        </div>

        <div className="home-journal__notes">
          <div className="journal-note">
            <span className="journal-note__number">01</span>
            <div>
              <h3>先记录，再补全</h3>
              <p>未知条目保留官方图鉴总数，不把猜测写成设定。</p>
            </div>
          </div>
          <div className="journal-note">
            <span className="journal-note__number">02</span>
            <div>
              <h3>每一页都有来处</h3>
              <p>条目详情附上截图与校对状态，方便之后回查。</p>
            </div>
          </div>
          <div className="journal-note">
            <span className="journal-note__number">03</span>
            <div>
              <h3>慢慢收集就好</h3>
              <p>不追赶版本进度，只把遇见的每一页认真写好。</p>
            </div>
          </div>
        </div>

        {planned.length > 0 ? (
          <div className="home-journal__planned">
            <span className="home-journal__planned-label">
              <Compass size={15} />
              正在装订的另外几册
            </span>
            <div>
              {planned.map((category) => (
                <span className="planned-pill" key={category.slug}>
                  {category.name}
                  <small>{formatNumber(category.total_count)}</small>
                </span>
              ))}
            </div>
            <Link to="/collection" className="icon-link" aria-label="查看全部即将开放的分类">
              <ArrowUpRight size={17} />
            </Link>
          </div>
        ) : null}
      </section>

      <section className="home-end">
        <span className="home-end__mark" aria-hidden="true">
          <Sparkles size={22} />
        </span>
        <p className="eyebrow">TODAY'S PAGE</p>
        <h2>今天想先翻哪一页？</h2>
        <div className="home-end__links">
          <Link to="/collection/plants">去田垄边看看</Link>
          <Link to="/collection/creatures">去水边等等</Link>
          <Link to="/collection/dishes">去厨房坐坐</Link>
        </div>
      </section>
    </div>
  );
}
