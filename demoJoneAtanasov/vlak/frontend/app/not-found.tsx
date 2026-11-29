import Link from "next/link";
import { Route } from "lucide-react";
import { Heading } from "../components/shared";

export default function NotFound() {
  return <>
    <Heading title="Страницата липсва">Провери адреса или се върни към планирането на пътуване.</Heading>
    <Link href="/" className="button"><Route size={18} aria-hidden="true"/>Към началото</Link>
  </>;
}
