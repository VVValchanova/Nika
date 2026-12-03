"use client";
/*
 * DevGallery — the living style guide at /dev/ui: every „Нишка“ primitive in every state,
 * dark and light side by side. Development builds only; not linked from the navigation.
 */
import { ArrowRight, Plus, QrCode, Trash2 } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { useState, type ReactNode } from "react";
import type { Line, Station } from "../lib/types";
import { PlannerFields, type JourneyDraft } from "./planner-fields";
import { useResource } from "./shared";
import { BoardingPass } from "./ui/BoardingPass";
import { Button } from "./ui/Button";
import { CommandPalette } from "./ui/CommandPalette";
import { DepartureRow } from "./ui/DepartureRow";
import { EmptyState } from "./ui/EmptyState";
import { Field, SelectField, TextArea } from "./ui/Field";
import { GlassPanel } from "./ui/GlassPanel";
import { Kbd } from "./ui/Kbd";
import { NetworkField } from "./ui/NetworkField";
import { NetworkStatic } from "./ui/NetworkStatic";
import { NumberTicker } from "./ui/NumberTicker";
import { RouteThread } from "./ui/RouteThread";
import { ScanVerdict, type Verdict } from "./ui/ScanVerdict";
import { SeatMap, type SeatInfo } from "./ui/SeatMap";
import { Segmented } from "./ui/Segmented";
import { Sheet } from "./ui/Sheet";
import { Skeleton } from "./ui/Skeleton";
import { SplitFlap } from "./ui/SplitFlap";
import { Stage } from "./ui/Stage";
import { StatusChip } from "./ui/StatusChip";
import { Tabs } from "./ui/Tabs";
import { ThreadSpinner } from "./ui/ThreadSpinner";
import { toast } from "./ui/Toast";
import { Toggle } from "./ui/Toggle";
import { Tooltip } from "./ui/Tooltip";
import { LogoMark } from "./ui/Logo";

const noStations: Station[] = [];
const noLines: Line[] = [];
const seats: SeatInfo[] = Array.from({ length: 16 }, (_, index) => ({
  id: `2-${index + 11}`, coach: 2, number: index + 11,
  state: index === 7 ? "selected" : [2, 3, 9, 14].includes(index) ? "taken" : index === 5 ? "pending" : index === 12 ? "conflict" : "free",
}));
const pass = { from: "София", to: "Бургас", leave: "08:10", arrive: "13:42", date: "1 дек 2026", trains: "L1f-08:10",
  klass: 2, seat: "Вагон 2, място 18", price: "18,40 €", name: "Пътник Тест" };

function Swatch({ name }: { name: string }) {
  return <div className="g-swatch"><i style={{ background: `var(${name})` }}/><code>{name}</code></div>;
}

function Column({ theme, children }: { theme: "dark" | "light"; children: ReactNode }) {
  return <div className="g-column" data-theme={theme}><p className="eyebrow">{theme === "dark" ? "Нощ" : "Ден"}</p>{children}</div>;
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return <section className="g-block"><h3>{title}</h3><div className="g-row">{children}</div></section>;
}

export function DevGallery() {
  const stations = useResource<Station[]>("/stations");
  const lines = useResource<Line[]>("/lines");
  const [draft, setDraft] = useState<JourneyDraft>({ from: "София", to: "Бургас", day: "" });
  const [seg, setSeg] = useState<"all" | "direct" | "first">("all");
  const [tab, setTab] = useState<"plovdiv" | "burgas" | "varna">("burgas");
  const [toggle, setToggle] = useState(true);
  const [sheet, setSheet] = useState(false);
  const [palette, setPalette] = useState(false);
  const [price, setPrice] = useState(18.4);
  const [verdict, setVerdict] = useState<Verdict>("valid");
  const [time, setTime] = useState("08:10");

  const primitives = (theme: "dark" | "light") => <Column theme={theme}>
    <Block title="Цветове">{["--bg", "--bg-elevated", "--glass-2", "--text", "--text-muted", "--text-subtle", "--primary",
      "--thread-1", "--thread-2", "--thread-3", "--ok-solid", "--delay-solid", "--bad-solid", "--info-solid", "--pass-paper"].map(name => <Swatch key={name} name={name}/>)}</Block>
    <Block title="Типография">
      <p className="g-display">Следваща спирка: <span className="thread-text">навсякъде.</span></p>
      <h2>Заглавие от второ ниво</h2><p>Основен текст, 17 px, ред 1,6. Жълта линия ѝ дължи.</p>
      <p className="eyebrow">Перон 3</p><code>L1f-08:10</code>
    </Block>
    <Block title="Бутони">
      <Button icon={<ArrowRight size={18}/>}>Намери влак</Button>
      <Button variant="secondary" icon={<Plus size={18}/>}>Добави пътник</Button>
      <Button variant="ghost">Назад</Button>
      <Button variant="danger" icon={<Trash2 size={18}/>}>Върни билета</Button>
      <Button loading icon={<ArrowRight size={18}/>}>Издаване…</Button>
      <Button disabled>Недостъпно</Button>
      <Button size="xl">Потвърди използване</Button>
    </Block>
    <Block title="Статуси"><StatusChip tone="ok">Навреме</StatusChip><StatusChip tone="delay">Закъснение +12 мин</StatusChip>
      <StatusChip tone="bad">Отменен</StatusChip><StatusChip tone="info">Демо</StatusChip><StatusChip>Директен</StatusChip></Block>
    <Block title="Контроли">
      <Segmented label="Филтър" value={seg} onChange={setSeg} options={[{ value: "all", label: "Всички" }, { value: "direct", label: "Без прекачване" }, { value: "first", label: "1 клас" }]}/>
      <Tabs label="Маршрут" value={tab} onChange={setTab} tabs={[{ value: "plovdiv", label: "София → Пловдив" }, { value: "burgas", label: "София → Бургас" }, { value: "varna", label: "София → Варна" }]}/>
      <Toggle label="Линията е активна" checked={toggle} onChange={setToggle}/>
      <Tooltip text="Ctrl + K"><button type="button" className="button button-secondary" onClick={() => setPalette(true)}>Команди <Kbd>K</Kbd></button></Tooltip>
      <Button variant="secondary" onClick={() => setSheet(true)}>Отвори лист</Button>
      <Button variant="secondary" onClick={() => toast("Промените са запазени.")}>Покажи известие</Button>
      <ThreadSpinner label="Зареждане"/>
    </Block>
    <Block title="Полета">
      <Field label="Имейл" type="email" placeholder="име@пример.bg"/>
      <Field label="Парола" type="password" error="Използвайте поне 12 знака."/>
      <SelectField label="Категория"><option>Закъснение</option><option>Гара</option></SelectField>
      <TextArea label="Описание" rows={3} hint="Поне 10 знака."/>
    </Block>
    <Block title="Плановик"><div className="g-wide"><PlannerFields variant="stage" draft={draft} stations={stations.value} onChange={setDraft} onSearch={event => event.preventDefault()}/></div></Block>
    <Block title="Табло и разделящи табелки">
      <div className="g-wide"><p className="g-flap"><SplitFlap value={time}/></p>
        <Button variant="secondary" onClick={() => setTime(value => value === "08:10" ? "08:22" : "08:10")}>Смени часа</Button>
        <p>Цена: <strong><NumberTicker value={price} format={value => value.toFixed(2).replace(".", ",") + " €"}/></strong></p>
        <Button variant="secondary" onClick={() => setPrice(value => value === 18.4 ? 36.8 : 18.4)}>Двама пътници</Button></div>
      <div className="g-wide"><DepartureRow trip={{ leave: "08:10", arrive: "13:42", from: "София", to: "Бургас", minutes: 332, transfers: 0, price: "18,40 €", trains: "L1f-08:10" }}
        action={<a className="button button-primary" href="#">Избери</a>}/></div>
      <div className="g-wide"><DepartureRow trip={{ leave: "12:30", arrive: "18:51", from: "София", to: "Бургас", minutes: 381, transfers: 1, price: "16,90 €", delay: 12, trains: "L2f-12:30 / L1f-15:05" }}
        action={<a className="button button-primary" href="#">Избери</a>}/></div>
    </Block>
    <Block title="Маршрут"><div className="g-wide"><RouteThread label="Спирки" stops={[
      { name: "София", time: "08:10", passed: true }, { name: "Пловдив", time: "09:58", passed: true },
      { name: "Стара Загора", time: "11:02", current: true, note: "Сега" }, { name: "Сливен", time: "12:15", delayed: true, note: "+6 мин" },
      { name: "Бургас", time: "13:42" }]}/></div></Block>
    <Block title="Места"><div className="g-wide"><SeatMap label="Място за пътник 1" seats={seats} onSelect={() => {}}/></div></Block>
    <Block title="Бордна карта"><div className="g-wide">
      <BoardingPass pass={pass} status={<StatusChip tone="ok" size="sm">Активен</StatusChip>}
        stub={<><div className="g-qr"><QRCodeCanvas value="demo-ticket-code" size={132} marginSize={2}/></div><Button icon={<QrCode size={18}/>}>Покажи QR</Button></>}/>
      <BoardingPass pass={{ ...pass, leave: "17:20", arrive: "19:05", to: "Пловдив" }} punched="Използван" status={<StatusChip size="sm">Използван</StatusChip>}/>
    </div></Block>
    <Block title="Проверка">
      <Segmented label="Резултат" value={verdict} onChange={setVerdict} options={[{ value: "valid", label: "Валиден" }, { value: "used", label: "Използван" }, { value: "invalid", label: "Невалиден" }]}/>
      <div className="g-wide"><ScanVerdict key={verdict + theme} kind={verdict} title={verdict === "valid" ? "Валиден билет" : verdict === "used" ? "Вече използван." : "Билетът не съществува."}>
        <p>{verdict === "valid" ? "Пътник Тест · вагон 2, място 18" : verdict === "used" ? "Проверен в 08:42" : "Проверете кода и курса."}</p></ScanVerdict></div>
    </Block>
    <Block title="Празно и грешка">
      <div className="g-wide"><EmptyState title="Няма влакове по избраните филтри." action={<Button variant="secondary">Промени филтрите</Button>}>Опитайте друга дата.</EmptyState></div>
      <div className="g-wide"><EmptyState kind="error" title="Няма връзка със сървъра.">Опитайте отново след малко.</EmptyState></div>
      <div className="g-wide"><Skeleton/></div>
    </Block>
    <Block title="Стъкло и сцена">
      <GlassPanel spotlight className="g-glass"><LogoMark size={40}/><p>Повърхност със светлина отгоре и прожектор след курсора.</p></GlassPanel>
      <div className="g-wide"><Stage className="g-stage" calm>
        <NetworkField stations={stations.value ?? noStations} lines={lines.value ?? noLines} route={["София", "Бургас"]} focus="center"/>
        <p className="g-stage-label">NetworkField · route</p></Stage></div>
      <div className="g-wide"><Stage className="g-stage" calm>
        <NetworkStatic stations={stations.value ?? noStations} lines={lines.value ?? noLines} route={["София", "Варна"]} focus="center"/>
        <p className="g-stage-label">NetworkStatic · резервен SVG</p></Stage></div>
    </Block>
  </Column>;

  return <div className="gallery">
    <header className="heading"><h1>Нишка · <span className="thread-text">компоненти</span></h1>
      <p>Всеки примитив във всяко състояние, нощ и ден един до друг.</p></header>
    <div className="g-columns">{primitives("dark")}{primitives("light")}</div>
    <Sheet open={sheet} onClose={() => setSheet(false)} title="Лист"><p>На телефон листът изплува отдолу.</p></Sheet>
    <CommandPalette open={palette} onOpenChange={setPalette} commands={[
      { id: "l1", label: "Линия L1", group: "Линии", run: () => toast("Линия L1") },
      { id: "off", label: "Деактивирай линия L3", group: "Действия", run: () => toast("Линия L3 е изключена") },
      { id: "n1", label: "Демонстрационни разписания", group: "Новини", run: () => toast("Публикация") },
    ]}/>
  </div>;
}
