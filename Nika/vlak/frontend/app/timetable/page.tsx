import { Suspense } from "react";
import { Loading } from "../../components/shared";
import { Timetable } from "../../components/timetable";

export default function Page() {
  return <Suspense fallback={<Loading/>}><Timetable/></Suspense>;
}
