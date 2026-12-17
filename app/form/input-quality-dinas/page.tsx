"use client";

import { Plus, X } from "lucide-react";
import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import ActionMenu from "../../components/ActionMenu";
import { useUser } from "../../context/UserContext";
import { compressImageFile } from "../../lib/localStore";

interface QualityDinasEntry {
  id: number;
  // Bagian: Petugas & Kunjungan
  namaBertugas: string;
  memberNonQa: string;
  tanggalKunjungan: string;
  tujuanKunjungan: string;
  // Bagian: Data Part
  partNomor: string;
  namaPart: string;
  model: string;
  customer: string;
  detailProblem: string;
  stokPartCustomer: number;
  jumlahNgRepair: number;
  jumlahNgSamaCustomer: number;
  analisisSingkat: string;
  remarks: string;
  // Bagian Foto
  fotoStdlKwitansi?: string;
  fotoSebelumRepair?: string;
  fotoSesudahRepair?: string;
  fotoLainnya?: string;
  createdBy: string;
}

type PhotoField =
  | "fotoStdlKwitansi"
  | "fotoSebelumRepair"
  | "fotoSesudahRepair"
  | "fotoLainnya";

const PHOTO_FIELDS: { key: PhotoField; label: string }[] = [
  { key: "fotoStdlKwitansi", label: "1. STDL & Kwitansi (Surat Jalan)" },
  { key: "fotoSebelumRepair", label: "2. Foto Sebelum Repair" },
  { key: "fotoSesudahRepair", label: "3. Foto Sesudah Repair" },
  { key: "fotoLainnya", label: "4. Foto Lainnya" },
];

export default function InputQualityDinasPage() {
  const { currentUser } = useUser();
  const [entries, setEntries] = useState<QualityDinasEntry[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [filterTanggal, setFilterTanggal] = useState("");

  useEffect(() => {
    let active = true;
    let lastJson = "";

    const syncQuality = () => {
      fetch("/api/quality-dinas", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!active || !data?.entries) return;
          const nextJson = JSON.stringify(data.entries);
          if (nextJson !== lastJson) {
            const isFirstLoad = lastJson === "";
            lastJson = nextJson;
            setEntries(data.entries);
            if (isFirstLoad && data.entries.length > 0) {
              setExpandedId(data.entries[0].id);
            }
          }
        })
        .catch(() => {});
    };

    syncQuality();
    const timer = setInterval(syncQuality, 3000);
    window.addEventListener("focus", syncQuality);

    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", syncQuality);
    };
  }, []);

  // Bagian: Petugas & Kunjungan
  const [namaBertugas, setNamaBertugas] = useState("");
  const [memberNonQa, setMemberNonQa] = useState("");
  const [tanggalKunjungan, setTanggalKunjungan] = useState("2026-12-16");
  const [tujuanKunjungan, setTujuanKunjungan] = useState("");

  // Bagian: Data Part
  const [partNomor, setPartNomor] = useState("");
  const [namaPart, setNamaPart] = useState("");
  const [model, setModel] = useState("");
  const [customer, setCustomer] = useState("");
  const [detailProblem, setDetailProblem] = useState("");
  const [stokPartCustomer, setStokPartCustomer] = useState("0");
  const [jumlahNgRepair, setJumlahNgRepair] = useState("0");
  const [jumlahNgSamaCustomer, setJumlahNgSamaCustomer] = useState("0");
  const [analisisSingkat, setAnalisisSingkat] = useState("");
  const [remarks, setRemarks] = useState("");

  // Bagian: Foto
  const [photos, setPhotos] = useState<Partial<Record<PhotoField, string>>>({});

  const canDelete = currentUser?.role === "Manager";

  const handlePhotoChange = async (
    key: PhotoField,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setPhotos((prev) => ({ ...prev, [key]: compressed }));
    } catch {
      // ignore invalid image
    }
  };

  const resetForm = () => {
    setNamaBertugas("");
    setMemberNonQa("");
    setTanggalKunjungan("2026-12-16");
    setTujuanKunjungan("");
    setPartNomor("");
    setNamaPart("");
    setModel("");
    setCustomer("");
    setDetailProblem("");
    setStokPartCustomer("0");
    setJumlahNgRepair("0");
    setJumlahNgSamaCustomer("0");
    setAnalisisSingkat("");
    setRemarks("");
    setPhotos({});
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!namaBertugas.trim() || !partNomor.trim() || !namaPart.trim()) return;

    const payload = {
      namaBertugas: namaBertugas.trim(),
      memberNonQa: memberNonQa.trim() || "-",
      tanggalKunjungan,
      tujuanKunjungan: tujuanKunjungan.trim(),
      partNomor: partNomor.trim(),
      namaPart: namaPart.trim(),
      model: model.trim(),
      customer: customer.trim(),
      detailProblem: detailProblem.trim(),
      stokPartCustomer: Math.max(0, Number(stokPartCustomer) || 0),
      jumlahNgRepair: Math.max(0, Number(jumlahNgRepair) || 0),
      jumlahNgSamaCustomer: Math.max(0, Number(jumlahNgSamaCustomer) || 0),
      analisisSingkat: analisisSingkat.trim(),
      remarks: remarks.trim() || "-",
      ...photos,
      createdBy: currentUser?.name ?? "Guest",
    };

    const res = await fetch("/api/quality-dinas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    const newEntry: QualityDinasEntry = {
      id: data.id || Date.now(),
      ...payload,
    };

    setEntries((prev) => [newEntry, ...prev]);
    setExpandedId(newEntry.id);
    resetForm();
    setShowForm(false);
    setSavedNotice("Laporan Input Quality Dinas berhasil disimpan.");
  };

  const deleteEntry = (id: number) => {
    if (!canDelete) return;
    setEntries((prev) => prev.filter((item) => item.id !== id));
    fetch(`/api/quality-dinas?id=${id}`, { method: "DELETE" }).catch(() => {});
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="mb-3 inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1 text-xs font-medium text-indigo-300">
            Form
          </span>
          <h1 className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
            Input Quality Dinas
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Laporan kunjungan dinas, data part NG, analisis, serta dokumentasi foto.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-90"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{showForm ? "Tutup Form" : "Input Quality Dinas"}</span>
        </button>
      </div>

      {savedNotice && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          <span>{savedNotice}</span>
          <button
            type="button"
            onClick={() => setSavedNotice(null)}
            className="cursor-pointer hover:text-white"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Form Input (muncul saat tombol + diklik) */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 space-y-6 rounded-2xl border border-white/10 bg-zinc-900/80 p-6 backdrop-blur-xl"
        >
          {/* Bagian: Petugas & Kunjungan */}
          <div>
            <h2 className="mb-4 border-b border-white/10 pb-2 text-sm font-semibold uppercase tracking-wider text-cyan-300">
              Bagian: Petugas & Kunjungan
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  1. Nama yang Bertugas
                </label>
                <input
                  type="text"
                  required
                  value={namaBertugas}
                  onChange={(e) => setNamaBertugas(e.target.value)}
                  placeholder="Contoh: Rendi, Angga, Salam"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  2. Member Selain Tim QA yang Ikut Serta
                </label>
                <input
                  type="text"
                  value={memberNonQa}
                  onChange={(e) => setMemberNonQa(e.target.value)}
                  placeholder="Nama member selain tim QA..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  3. Tanggal Kunjungan
                </label>
                <input
                  type="date"
                  required
                  value={tanggalKunjungan}
                  onChange={(e) => setTanggalKunjungan(e.target.value)}
                  onClick={(e) => {
                    try {
                      e.currentTarget.showPicker?.();
                    } catch {
                      // fallback to native date input focus
                    }
                  }}
                  className="w-full cursor-pointer rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white outline-none [color-scheme:dark] focus:border-indigo-400/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  4. Tujuan Kunjungan ke Customer
                </label>
                <input
                  type="text"
                  required
                  value={tujuanKunjungan}
                  onChange={(e) => setTujuanKunjungan(e.target.value)}
                  placeholder="Tujuan kunjungan..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                />
              </div>
            </div>
          </div>

          {/* Bagian: Data Part */}
          <div>
            <h2 className="mb-4 border-b border-white/10 pb-2 text-sm font-semibold uppercase tracking-wider text-indigo-300">
              Bagian: Data Part
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  1. Part Nomor
                </label>
                <input
                  type="text"
                  required
                  value={partNomor}
                  onChange={(e) => setPartNomor(e.target.value)}
                  placeholder="Nomor part..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  2. Nama Part
                </label>
                <input
                  type="text"
                  required
                  value={namaPart}
                  onChange={(e) => setNamaPart(e.target.value)}
                  placeholder="Nama part..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  3. Model
                </label>
                <input
                  type="text"
                  required
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="Model..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  4. Customer
                </label>
                <input
                  type="text"
                  required
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                  placeholder="Nama customer..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Jumlah Stok Part Serupa di Customer
                </label>
                <input
                  type="number"
                  min={0}
                  value={stokPartCustomer}
                  onChange={(e) => setStokPartCustomer(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-400/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Jumlah NG Part yang di-Repair
                </label>
                <input
                  type="number"
                  min={0}
                  value={jumlahNgRepair}
                  onChange={(e) => setJumlahNgRepair(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-400/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Jumlah NG yang Sama di Customer
                </label>
                <input
                  type="number"
                  min={0}
                  value={jumlahNgSamaCustomer}
                  onChange={(e) => setJumlahNgSamaCustomer(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-400/70"
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Detail Problem
                </label>
                <textarea
                  rows={3}
                  required
                  value={detailProblem}
                  onChange={(e) => setDetailProblem(e.target.value)}
                  placeholder="Jelaskan detail problem yang ditemukan..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Analisis Singkat
                </label>
                <textarea
                  rows={3}
                  required
                  value={analisisSingkat}
                  onChange={(e) => setAnalisisSingkat(e.target.value)}
                  placeholder="Tuliskan analisis singkat penyebab masalah..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Remarks
              </label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Catatan tambahan / remarks..."
                className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
              />
            </div>
          </div>

          {/* Bagian Foto */}
          <div>
            <h2 className="mb-4 border-b border-white/10 pb-2 text-sm font-semibold uppercase tracking-wider text-purple-300">
              Bagian Foto
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PHOTO_FIELDS.map((pf) => {
                const preview = photos[pf.key];
                return (
                  <div
                    key={pf.key}
                    className="flex flex-col justify-between rounded-xl border border-white/10 bg-zinc-950/60 p-3"
                  >
                    <p className="mb-2 text-xs font-medium text-zinc-300">
                      {pf.label}
                    </p>
                    {preview ? (
                      <div className="relative mb-2 overflow-hidden rounded-lg border border-white/10">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={preview}
                          alt={pf.label}
                          className="h-28 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPhotos((prev) => ({
                              ...prev,
                              [pf.key]: undefined,
                            }))
                          }
                          className="absolute right-1.5 top-1.5 cursor-pointer rounded bg-black/75 px-2 py-0.5 text-[10px] text-white"
                        >
                          Hapus
                        </button>
                      </div>
                    ) : (
                      <div className="mb-2 flex h-28 items-center justify-center rounded-lg border border-dashed border-white/10 text-[11px] text-zinc-500">
                        Belum ada foto
                      </div>
                    )}
                    <label className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-center text-xs font-medium text-zinc-200 transition hover:bg-white/10">
                      Pilih Foto
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePhotoChange(pf.key, e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/10"
            >
              Batal
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-90"
            >
              Simpan Laporan
            </button>
          </div>
        </form>
      )}

      {/* Filter Tanggal Kunjungan */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium text-zinc-400">
          Menampilkan{" "}
          {
            entries.filter(
              (item) => !filterTanggal || item.tanggalKunjungan === filterTanggal
            ).length
          }{" "}
          laporan
        </p>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={filterTanggal}
            onChange={(e) => setFilterTanggal(e.target.value)}
            onClick={(e) => {
              try {
                e.currentTarget.showPicker?.();
              } catch {
                // ignore
              }
            }}
            aria-label="Filter Tanggal Kunjungan"
            className="cursor-pointer rounded-xl border border-white/10 bg-zinc-900/75 px-3 py-1.5 text-xs text-white outline-none [color-scheme:dark] focus:border-indigo-400/70"
          />
          {filterTanggal && (
            <button
              type="button"
              onClick={() => setFilterTanggal("")}
              className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10"
            >
              Semua Tanggal
            </button>
          )}
        </div>
      </div>

      {/* Daftar Laporan Quality Dinas */}
      <div className="space-y-4">
        {entries
          .filter(
            (item) => !filterTanggal || item.tanggalKunjungan === filterTanggal
          )
          .map((item) => {
          const isOpen = expandedId === item.id;
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 backdrop-blur-xl"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : item.id)}
                  className="flex-1 cursor-pointer text-left"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-indigo-500/20 px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo-300">
                      {item.partNomor}
                    </span>
                    <span className="text-base font-semibold text-white">
                      {item.namaPart} ({item.model})
                    </span>
                    <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-xs text-cyan-300">
                      {item.customer}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    Tanggal: {item.tanggalKunjungan} • Petugas:{" "}
                    <span className="text-zinc-200">{item.namaBertugas}</span> •
                    Diinput oleh: {item.createdBy}
                  </p>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : item.id)}
                    className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10"
                  >
                    {isOpen ? "Tutup Detail" : "Lihat Detail"}
                  </button>
                  {canDelete ? (
                    <ActionMenu
                      onEdit={() => {
                        setNamaBertugas(item.namaBertugas);
                        setMemberNonQa(item.memberNonQa);
                        setTanggalKunjungan(item.tanggalKunjungan);
                        setTujuanKunjungan(item.tujuanKunjungan);
                        setPartNomor(item.partNomor);
                        setNamaPart(item.namaPart);
                        setModel(item.model);
                        setCustomer(item.customer);
                        setDetailProblem(item.detailProblem);
                        setStokPartCustomer(String(item.stokPartCustomer));
                        setJumlahNgRepair(String(item.jumlahNgRepair));
                        setJumlahNgSamaCustomer(
                          String(item.jumlahNgSamaCustomer)
                        );
                        setAnalisisSingkat(item.analisisSingkat);
                        setRemarks(item.remarks);
                        setShowForm(true);
                      }}
                      onDelete={() => deleteEntry(item.id)}
                    />
                  ) : (
                    <span className="text-[11px] text-zinc-600">
                      Khusus Manager
                    </span>
                  )}
                </div>
              </div>

              {isOpen && (
                <div className="mt-4 space-y-4 border-t border-white/10 pt-4 text-xs">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl bg-zinc-950/60 p-3">
                      <p className="text-zinc-500">Member Non-QA</p>
                      <p className="mt-1 font-medium text-zinc-200">
                        {item.memberNonQa}
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-950/60 p-3">
                      <p className="text-zinc-500">Tujuan Kunjungan</p>
                      <p className="mt-1 font-medium text-zinc-200">
                        {item.tujuanKunjungan || "-"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-950/60 p-3">
                      <p className="text-zinc-500">Stok / NG Repair / NG Sama</p>
                      <p className="mt-1 font-mono font-semibold text-cyan-300">
                        {item.stokPartCustomer} / {item.jumlahNgRepair} /{" "}
                        {item.jumlahNgSamaCustomer}
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-950/60 p-3">
                      <p className="text-zinc-500">Remarks</p>
                      <p className="mt-1 font-medium text-zinc-200">
                        {item.remarks}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-zinc-950/60 p-3">
                      <p className="text-zinc-500">Detail Problem</p>
                      <p className="mt-1 text-zinc-200">{item.detailProblem}</p>
                    </div>
                    <div className="rounded-xl bg-zinc-950/60 p-3">
                      <p className="text-zinc-500">Analisis Singkat</p>
                      <p className="mt-1 text-zinc-200">{item.analisisSingkat}</p>
                    </div>
                  </div>

                  {(item.fotoStdlKwitansi ||
                    item.fotoSebelumRepair ||
                    item.fotoSesudahRepair ||
                    item.fotoLainnya) && (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {PHOTO_FIELDS.map((pf) => {
                        const img = item[pf.key];
                        if (!img) return null;
                        return (
                          <div
                            key={pf.key}
                            className="overflow-hidden rounded-xl border border-white/10 bg-zinc-950/60 p-2"
                          >
                            <p className="mb-1.5 text-[11px] text-zinc-400">
                              {pf.label}
                            </p>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={img}
                              alt={pf.label}
                              className="h-32 w-full rounded-lg object-cover"
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
