import { Heading } from "../../components/shared";
import { InstallAction } from "../../components/pwa";

export default function Page() {
  return <><Heading title="Инсталиране на Nika">Отваряй Nika направо от началния екран.</Heading>
    <article className="panel prose">
      <InstallAction/>
      <h2>iPhone и iPad</h2>
      <p>Отвори Nika в Safari. Избери „Споделяне“, „Добави към началния екран“ и „Отвори като уеб приложение“.</p>
      <h2>Android</h2>
      <p>В Chrome отвори менюто и избери „Инсталиране на приложение“ или „Добавяне към началния екран“.</p>
      <h2>Компютър</h2>
      <p>В Chrome или Edge използвай бутона за инсталиране в адресната лента, когато е наличен.</p>
      <p>За инсталиране на телефона отвори HTTPS адреса на Nika. За резервация е нужна интернет връзка.</p>
    </article>
  </>;
}
