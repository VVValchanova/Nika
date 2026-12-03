"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Heading, Loading, Notice, Status, useResource } from "../../../components/shared";
import type { Article } from "../../../lib/types";

export default function Page() {
  const { slug } = useParams<{ slug: string }>();
  const article = useResource<Article>("/news/" + encodeURIComponent(slug));
  if (article.error) return <><Heading title="Новини"/><Notice>{article.error}</Notice><Link href="/news">Към всички новини</Link></>;
  if (!article.value) return <Loading/>;
  const { title, summary, body, category, published } = article.value;
  return <><Link href="/news">Към всички новини</Link><Heading title={title}>{summary}</Heading>
    <article className="panel prose">
      <div className="result-meta"><Status>{category}</Status><time dateTime={published}>{published}</time></div>
      <p className="article-body">{body}</p>
    </article></>;
}
