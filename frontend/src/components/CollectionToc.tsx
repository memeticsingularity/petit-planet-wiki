import { ListTree } from "lucide-react";
import type { SectionSummary } from "../lib/types";

export function CollectionToc({
  sections,
  activeSection,
  onJump,
  entryCount,
  totalCount,
  totalLabel = "本站收录",
}: {
  sections: SectionSummary[];
  activeSection: string;
  onJump: (slug: string) => void;
  entryCount: number;
  totalCount: number;
  totalLabel?: string;
}) {
  return (
    <nav className="catalog-toc" aria-label="本册目录">
      <header className="catalog-toc__head">
        <h2>
          <ListTree size={14} />
          本册目录
        </h2>
        <span>
          {entryCount} / {totalCount}
        </span>
      </header>

      <ol className="catalog-toc__list">
        <li className={activeSection === "all" ? "is-active" : ""}>
          <button type="button" onClick={() => onJump("all")}>
            <span className="catalog-toc__name">全部条目</span>
            <span className="catalog-toc__count">{entryCount}</span>
          </button>
        </li>
        {sections.map((section) => (
          <li
            key={section.slug}
            className={activeSection === section.slug ? "is-active" : ""}
          >
            <button type="button" onClick={() => onJump(section.slug)}>
              <span className="catalog-toc__name">{section.name}</span>
              <span className="catalog-toc__count">{section.entry_count}</span>
            </button>
            {section.groups.length ? (
              <ul className="catalog-toc__groups">
                {section.groups.map((group) => (
                  <li key={group.slug}>
                    <a href={`#group-${group.slug}`}>
                      <span>{group.name}</span>
                      <span>
                        {group.entry_count}/{group.total_count}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ol>

      <p className="catalog-toc__note">
        {totalLabel}已整理 {entryCount} 条，官方图鉴共 {totalCount} 条。
      </p>
    </nav>
  );
}
