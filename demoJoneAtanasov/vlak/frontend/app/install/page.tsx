"use client";

import { useTranslations } from "../../components/locale";

import { Heading } from "../../components/shared";

export default function Page() {
  const t = useTranslations();
  return <><Heading title={t("ui.install-nika")}>{t("ui.launch-the-app-from-your")}</Heading>
    <article className="panel prose">
      <h2>Android</h2><p>{t("ui.in-chrome-open-the-menu")}</p>
      <h2>{t("ui.iphone-and-ipad")}</h2><p>{t("ui.in-safari-select-share-then")}</p>
      <h2>{t("ui.desktop")}</h2><p>{t("ui.in-chrome-or-edge-use")}</p>
      <p>{t("ui.use-an-https-address-browsers")}</p>
    </article>
  </>;
}
