"use client";

import { CalendarDays, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { Heading, Loading, Notice, Status, useResource } from "../../components/shared";
import type { Article } from "../../lib/types";

export default function Page() {
  const [category, setCategory] = useState("");
  const news = useResource<Article[]>("/news");
  const categories = Array.from(new Set(news.value?.map(article => article.category)));
  const articles = news.value?.filter(article => !category || article.category === category);
  return <>
    <Heading title="Новини">Съобщения и информация за пътуването с Влак+.</Heading>
    {news.error ? <Notice>{news.error}</Notice> : !articles ? <Loading/> : <>
      <div className="filters" aria-label="Категории">
        {["", ...categories].map(value => <button key={value} type="button" className="secondary"
          aria-pressed={category === value} onClick={() => setCategory(value)}>{value || "Всички"}</button>)}
      </div>
      <section className="news-grid" aria-label="Публикации">
        {articles.map((article, index) => <motion.article className="panel news-card" key={article.slug}
          initial={{ opacity: .65, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          transition={{ duration: .18, delay: Math.min(index, 4) * .04 }}>
          <div className="result-meta"><Status>{article.category}</Status>
            <span><CalendarDays size={16} aria-hidden="true"/><time dateTime={article.published}>{article.published}</time></span></div>
          <h2><Link href={"/news/" + article.slug}>{article.title}</Link></h2>
          <p>{article.summary}</p>
          <Link href={"/news/" + article.slug} aria-label={`Прочети ${article.title}`}>Прочети <ChevronRight size={16} aria-hidden="true"/></Link>
        </motion.article>)}
      </section>
      {!articles.length && <p>Няма публикации в тази категория.</p>}
    </>}
  </>;
}
