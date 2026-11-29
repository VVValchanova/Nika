import { PassengerChat } from "../../components/passenger-chat";
import { Heading } from "../../components/shared";

export default function Page() {
  return <>
    <Heading title="Помощник Nika">Демо разписания, билети и проследяване на влакове.</Heading>
    <section className="chat-page panel" aria-label="Помощник Nika"><PassengerChat/></section>
  </>;
}
