"use client";

import { useLocale, useRailCopy, useTranslations } from "../../components/locale";

import { CalendarDays, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import Link from "../../components/locale";
import { useState } from "react";
import { Heading, Loading, Notice, Status, useResource } from "../../components/shared";
import type { Article } from "../../lib/types";

export default function Page() {
  const t = useTranslations();
  const display = useRailCopy();
  const locale = useLocale();
  const [category, setCategory] = useState("");
  const news = useResource<Article[]>("/news");
  const categories = Array.from(new Set(news.value?.map(article => article.category)));
  const articles = news.value?.filter(article => !category || article.category === category);
  return <>
    <Heading title={t("ui.news")}>{t("ui.notices-and-travel-information-from")}</Heading>
    {news.error ? <Notice>{news.error}</Notice> : !articles ? <Loading/> : <>
      <div className="filters" aria-label={t("ui.categories")}>
        {["", ...categories].map(value => <button key={value} type="button" className="secondary"
          aria-pressed={category === value} onClick={() => setCategory(value)}>{value ? display(value) : t("ui.all")}</button>)}
      </div>
      <section className="news-grid" aria-label={t("ui.articles")}>
        {articles.map((article, index) => <motion.article className="panel news-card" key={article.slug}
          initial={{ opacity: .65, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          transition={{ duration: .18, delay: Math.min(index, 4) * .04 }}>
          <div className="result-meta"><Status>{display(article.category)}</Status>
            <span><CalendarDays size={16} aria-hidden="true"/><time dateTime={article.published}>{new Date(article.published).toLocaleDateString(locale === "bg" ? "bg-BG" : "en-GB", { timeZone: "UTC" })}</time></span></div>
          <h2><Link href={"/news/" + article.slug}>{display(article.title)}</Link></h2>
          <p>{display(article.summary)}</p>
          <Link href={"/news/" + article.slug} aria-label={t("ui.read-0", display(article.title))}>{t("ui.read")} <ChevronRight size={16} aria-hidden="true"/></Link>
        </motion.article>)}
      </section>
      {!articles.length && <p>{t("ui.there-are-no-articles-in")}</p>}
    </>}
  </>;
}
