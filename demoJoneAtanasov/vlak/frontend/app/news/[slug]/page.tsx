"use client";

import { useLocale, useRailCopy, useTranslations } from "../../../components/locale";

import Link from "../../../components/locale";
import { useParams } from "next/navigation";
import { Heading, Loading, Notice, Status, useResource } from "../../../components/shared";
import type { Article } from "../../../lib/types";

export default function Page() {
  const t = useTranslations();
  const display = useRailCopy();
  const locale = useLocale();
  const { slug } = useParams<{ slug: string }>();
  const article = useResource<Article>("/news/" + encodeURIComponent(slug));
  if (article.error) return <><Heading title={t("ui.news")}/><Notice>{article.error}</Notice><Link href="/news">{t("ui.all-news")}</Link></>;
  if (!article.value) return <Loading/>;
  const { title, summary, body, category, published } = article.value;
  return <><Link href="/news">{t("ui.all-news")}</Link><Heading title={display(title)}>{display(summary)}</Heading>
    <article className="panel prose">
      <div className="result-meta"><Status>{display(category)}</Status><time dateTime={published}>{new Date(published).toLocaleDateString(locale === "bg" ? "bg-BG" : "en-GB", { timeZone: "UTC" })}</time></div>
      <p className="article-body" lang={locale === "en" && /[А-Яа-я]/.test(body) && display(body) === body ? "bg" : locale}>{display(body)}</p>
    </article></>;
}
