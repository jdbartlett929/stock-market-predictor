import { NextResponse } from "next/server";
import results from "@/app/data/model-results.json";

export async function GET(request: Request) {
  const ticker = new URL(request.url).searchParams.get("ticker")?.toUpperCase();
  if (ticker !== "AAPL") {
    return NextResponse.json({ error: "The bundled reproducible demo currently supports AAPL." }, { status: 400 });
  }
  return NextResponse.json({ ticker: results.ticker, prediction: results.prediction, generatedAt: results.generatedAt });
}
