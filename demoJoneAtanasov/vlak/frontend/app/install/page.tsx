import { Heading } from "../../components/shared";

export default function Page() {
  return <><Heading title="Инсталиране на Nika">Стартирайте приложението от началния екран или менюто на компютъра.</Heading>
    <article className="panel prose">
      <h2>Android</h2><p>В Chrome отворете менюто и изберете „Инсталиране на приложение“ или „Добавяне към началния екран“.</p>
      <h2>iPhone и iPad</h2><p>В Safari отворете „Споделяне“, после „Добавяне към началния екран“.</p>
      <h2>Компютър</h2><p>В Chrome или Edge използвайте иконата за инсталиране в адресната лента или командата за инсталиране в менюто.</p>
      <p>Използвайте адрес с HTTPS. За разработка браузърите приемат и localhost.</p>
    </article>
  </>;
}
