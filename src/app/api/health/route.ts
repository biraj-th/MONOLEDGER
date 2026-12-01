import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = await getDb();
    const blobConfigured = Boolean(process.env.STORAGE_CONNECTION_STRING);
    return NextResponse.json({
      status: "ok",
      databaseDialect: db.dialect,
      azureBlobConfigured: blobConfigured,
      storageContainer: process.env.AZURE_STORAGE_CONTAINER ?? "monoledger-receipts",
    });
  } catch (err) {
    console.error("GET /api/health error:", err);
    return NextResponse.json(
      { status: "error", error: "Database initialization failed" },
      { status: 500 }
    );
  }
}
