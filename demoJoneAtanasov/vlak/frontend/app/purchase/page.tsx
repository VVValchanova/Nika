import { Suspense } from "react";
import { Purchase } from "../../components/sales";
import { Loading } from "../../components/shared";

export default function Page() {
  return <Suspense fallback={<Loading/>}><Purchase/></Suspense>;
}
