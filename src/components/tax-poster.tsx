"use client";

import { useLocale } from "next-intl";
import { useState, useRef, useEffect } from "react";
import { Download, Share2, X } from "lucide-react";
import { SITE_DOMAIN } from "@/lib/site";

const labels = {
  zh: [
    "制作分享海报",
    "我算过今年的税了",
    "你也来算算？",
    "显示预估年税额",
    "显示年收入（不含股息）",
    "预估年税额",
    "年收入 · 不含股息",
    "仅供估算，申报前请核实",
    "在本机生成。分享前请检查图中金额。",
    "保存图片",
    "分享",
    "关闭",
    "无法生成或分享，请重试或保存图片。",
    "生成中…",
    "马来西亚个人所得税",
  ],
  en: [
    "Create poster",
    "I estimated my tax",
    "What about you?",
    "Show estimated annual tax",
    "Show annual income excluding dividends",
    "Estimated annual tax",
    "Income excluding dividends",
    "Estimate only. Verify before filing.",
    "Created on this device. Check the amounts before sharing.",
    "Download",
    "Share",
    "Close",
    "Try again or download the image.",
    "Preparing…",
    "Malaysian personal income tax",
  ],
  ms: [
    "Buat poster",
    "Saya dah kira cukai",
    "Anda pula?",
    "Papar anggaran cukai tahunan",
    "Papar pendapatan tanpa dividen",
    "Anggaran cukai tahunan",
    "Pendapatan tanpa dividen",
    "Anggaran sahaja. Semak sebelum memfailkan.",
    "Dijana pada peranti ini. Semak angka sebelum berkongsi.",
    "Simpan",
    "Kongsi",
    "Tutup",
    "Cuba lagi atau simpan imej.",
    "Menjana…",
    "Cukai pendapatan individu Malaysia",
  ],
};
type Props = { year: number; income: number; tax: number };
export function TaxPoster(props: Props) {
  const [open, setOpen] = useState(false);
  const locale = useLocale();
  const copy = labels[locale as keyof typeof labels] ?? labels.en;
  return (
    <>
      <button
        type="button"
        className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary p-3 text-sm font-semibold text-primary-foreground"
        onClick={() => setOpen(true)}
      >
        <Share2 size={18} />
        {copy[0]}
      </button>
      {open && (
        <Editor
          key={[props.year, props.income, props.tax, locale].join("-")}
          {...props}
          copy={copy}
          close={() => setOpen(false)}
        />
      )}
    </>
  );
}

function Editor({
  year,
  income,
  tax,
  copy,
  close,
}: Props & { copy: string[]; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [showTax, setTax] = useState(false);
  const [showIncome, setIncome] = useState(false);
  const [story, setStory] = useState(false);
  const [rendered, setRendered] = useState<{
    id: string;
    url: string;
    file: File;
  } | null>(null);
  const [error, setError] = useState(false);
  const id = JSON.stringify([showTax, showIncome, story]);
  const ready = rendered?.id === id ? rendered : null;
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  useEffect(() => {
    let active = true;
    let url = "";
    async function draw() {
      const img = new Image();
      img.src = "/kl-dusk.webp";
      await img.decode();
      if (!active) return;
      const canvas = document.createElement("canvas");
      const height = story ? 1920 : 1440;
      canvas.width = 1080;
      canvas.height = height;
      const g = canvas.getContext("2d")!;
      const y = story ? 280 : 112;
      g.fillStyle = "#021333";
      g.fillRect(0, 0, 1080, height);
      const photoTop = story ? 600 : 319;
      g.drawImage(img, 0, photoTop, 1080, 1080);
      const fade = g.createLinearGradient(0, photoTop, 0, photoTop + 380);
      fade.addColorStop(0, "#021333");
      fade.addColorStop(1, "rgba(2,19,51,0)");
      g.fillStyle = fade;
      g.fillRect(0, photoTop, 1080, 380);
      const write = (
        s: string,
        x: number,
        baseline: number,
        size: number,
        color = "#fff",
        width = 932,
      ) => {
        g.fillStyle = color;
        g.font = "bold " + size + "px Arial, sans-serif";
        g.fillText(s, x, baseline, width);
      };
      const gold = "#ffd457";
      write("MYTax", 72, y, 56);
      write("MALAYSIA    /    YA " + year, 587, y - 4, 32, gold, 420);
      g.fillStyle = gold;
      g.fillRect(74, y + 49, 86, 6);
      write(copy[14], 74, y + 127, 42, "#a9dfff");
      write(copy[1], 68, y + 254, 98);
      const money = (v: number) =>
        "RM " +
        v.toLocaleString("en-MY", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
      const entries = [];
      if (showTax) entries.push([copy[5], money(tax)]);
      if (showIncome) entries.push([copy[6], money(income)]);
      if (!entries.length) write(copy[2], 72, y + 365, 72, gold, 595);
      entries.forEach(([label, value], index) => {
        const baseline = y + 348 + index * 129;
        write(label, 74, baseline, 34, "#c7e9ff", 560);
        write(value, 71, baseline + 72, 67, gold, 566);
      });
      const footer = story ? height - 172 : height - 56;
      g.fillStyle = "#021333";
      g.fillRect(0, footer - 76, 1080, 200);
      g.fillStyle = gold;
      g.fillRect(0, footer - 77, 1080, 5);
      write(SITE_DOMAIN, 72, footer, 42, gold, 355);
      write(copy[7], 460, footer, 31, "#ddeaff", 548);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      if (!active) return;
      if (!blob) throw Error("PNG");
      url = URL.createObjectURL(blob);
      setRendered({
        id,
        url,
        file: new File([blob], "MYTax-YA" + year + ".png", {
          type: "image/png",
        }),
      });
    }
    draw().catch(() => {
      if (active) setError(true);
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [copy, id, income, showIncome, showTax, story, tax, year]);
  function change(update: () => void) {
    setRendered(null);
    setError(false);
    update();
  }
  async function share() {
    if (!ready) return;
    try {
      await navigator.share({ files: [ready.file] });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError(true);
    }
  }
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      aria-labelledby="poster-heading"
      className="m-auto max-h-[94dvh] w-[min(94vw,480px)] overflow-auto rounded-2xl border bg-card p-4 text-card-foreground shadow-xl backdrop:bg-slate-950/75"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold" id="poster-heading">
          {copy[0]}
        </h2>
        <button
          type="button"
          onClick={close}
          className="p-2"
          aria-label={copy[11]}
        >
          <X />
        </button>
      </div>
      <div className="flex h-[43dvh] justify-center rounded-xl bg-muted p-2">
        {ready ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ready.url}
            className="max-h-full rounded-md object-contain"
            alt={copy[0]}
          />
        ) : (
          <span role="status">{error ? "" : copy[13]}</span>
        )}
      </div>
      <div className="my-3 flex gap-2">
        {["3:4", "9:16"].map((label, i) => (
          <button
            key={label}
            type="button"
            className="flex-1 rounded-md border p-2 font-semibold aria-pressed:bg-accent aria-pressed:text-primary"
            aria-pressed={story === !!i}
            onClick={() => {
              if (story !== !!i) change(() => setStory(!!i));
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-3 py-2 text-sm">
        <input
          className="size-5"
          type="checkbox"
          checked={showTax}
          onChange={() => change(() => setTax(!showTax))}
        />
        {copy[3]}
      </label>
      <label className="flex items-center gap-3 py-2 text-sm">
        <input
          className="size-5"
          type="checkbox"
          checked={showIncome}
          onChange={() => change(() => setIncome(!showIncome))}
        />
        {copy[4]}
      </label>
      <p className="my-2 text-sm text-muted-foreground">{copy[8]}</p>
      {error && <p role="alert">{copy[12]}</p>}
      {ready && (
        <div className="flex gap-2">
          <a
            download={ready.file.name}
            href={ready.url}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary p-3 text-primary-foreground"
          >
            <Download size={18} />
            {copy[9]}
          </a>
          {navigator.canShare?.({ files: [ready.file] }) && (
            <button
              className="flex flex-1 items-center justify-center gap-2 rounded-lg border p-3"
              type="button"
              onClick={share}
            >
              <Share2 size={18} />
              {copy[10]}
            </button>
          )}
        </div>
      )}
    </dialog>
  );
}
