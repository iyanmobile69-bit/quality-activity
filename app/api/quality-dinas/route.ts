import type mysql from "mysql2/promise";
import { NextResponse } from "next/server";
import { ensureDatabaseReady, getPool } from "../../lib/db";

function mapQualityRow(r: mysql.RowDataPacket) {
  return {
    id: Number(r.id),
    namaBertugas: String(r.nama_bertugas),
    memberNonQa: String(r.member_non_qa),
    tanggalKunjungan: String(r.tanggal_kunjungan),
    tujuanKunjungan: String(r.tujuan_kunjungan),
    partNomor: String(r.part_nomor),
    namaPart: String(r.nama_part),
    model: String(r.model),
    customer: String(r.customer),
    detailProblem: String(r.detail_problem),
    stokPartCustomer: Number(r.stok_part_customer || 0),
    jumlahNgRepair: Number(r.jumlah_ng_repair || 0),
    jumlahNgSamaCustomer: Number(r.jumlah_ng_sama_customer || 0),
    analisisSingkat: String(r.analisis_singkat),
    remarks: String(r.remarks),
    fotoStdlKwitansi: r.foto_stdl_kwitansi ? String(r.foto_stdl_kwitansi) : undefined,
    fotoSebelumRepair: r.foto_sebelum_repair ? String(r.foto_sebelum_repair) : undefined,
    fotoSesudahRepair: r.foto_sesudah_repair ? String(r.foto_sesudah_repair) : undefined,
    fotoLainnya: r.foto_lainnya ? String(r.foto_lainnya) : undefined,
    createdBy: String(r.created_by),
  };
}

export async function GET() {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT * FROM quality_dinas ORDER BY id DESC"
    );
    return NextResponse.json({ entries: rows.map(mapQualityRow) });
  } catch (err) {
    console.error("GET /api/quality-dinas error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const body = await req.json();

    const [res] = await pool.query<mysql.ResultSetHeader>(
      `INSERT INTO quality_dinas (
        nama_bertugas, member_non_qa, tanggal_kunjungan, tujuan_kunjungan,
        part_nomor, nama_part, model, customer, detail_problem,
        stok_part_customer, jumlah_ng_repair, jumlah_ng_sama_customer,
        analisis_singkat, remarks,
        foto_stdl_kwitansi, foto_sebelum_repair, foto_sesudah_repair, foto_lainnya,
        created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(body.namaBertugas),
        String(body.memberNonQa || "-"),
        String(body.tanggalKunjungan),
        String(body.tujuanKunjungan || ""),
        String(body.partNomor),
        String(body.namaPart),
        String(body.model || ""),
        String(body.customer || ""),
        String(body.detailProblem || ""),
        Number(body.stokPartCustomer || 0),
        Number(body.jumlahNgRepair || 0),
        Number(body.jumlahNgSamaCustomer || 0),
        String(body.analisisSingkat || ""),
        String(body.remarks || "-"),
        body.fotoStdlKwitansi ? String(body.fotoStdlKwitansi) : null,
        body.fotoSebelumRepair ? String(body.fotoSebelumRepair) : null,
        body.fotoSesudahRepair ? String(body.fotoSesudahRepair) : null,
        body.fotoLainnya ? String(body.fotoLainnya) : null,
        String(body.createdBy || "Guest"),
      ]
    );

    return NextResponse.json({ ok: true, id: res.insertId });
  } catch (err) {
    console.error("POST /api/quality-dinas error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    await pool.query("DELETE FROM quality_dinas WHERE id = ?", [id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/quality-dinas error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
