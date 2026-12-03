import { Suspense } from "react";
import { Auth } from "../../components/auth";
import { Loading } from "../../components/shared";

export default function Page() {
  return <Suspense fallback={<Loading/>}><Auth register/></Suspense>;
}
