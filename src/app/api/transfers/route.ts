import { requireAdminSession } from "@/lib/admin-api-auth";
import { NextRequest, NextResponse } from "next/server";
import { adminTransferService } from "@/lib/admin-firestore-services";
import { getCachedTransfers, revalidateCatalogPages } from "@/lib/public-data-cache";
import { adminDb } from "@/lib/firebase-admin";
import { getTransferCreateValidationError } from "@/lib/catalog-validation";
import { getCatalogWriteError } from "@/lib/catalog-api-errors";

// GET /api/transfers - Get all transfers
export async function GET(request: NextRequest) {
  try {
    const onlyActive =
      request.nextUrl.searchParams.get("active") === "true";
    const transfers = await getCachedTransfers(onlyActive);
    return NextResponse.json(transfers);
  } catch (error) {
    console.error("Error fetching transfers:", error);
    return NextResponse.json(
      { error: "Failed to fetch transfers" },
      { status: 500 }
    );
  }
}

// POST /api/transfers - Create transfer
export async function POST(request: NextRequest) {
  const authResult = await requireAdminSession(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await request.json();
    const validationError = getTransferCreateValidationError(body);
    if (validationError) {
      return NextResponse.json(
        { error: validationError },
        { status: 400 }
      );
    }

    if (!adminDb) {
      console.error("Firebase Admin Firestore is not configured; refusing to create transfer.");
      return NextResponse.json(
        { error: "Cadastro indisponível: o Firebase Admin não está configurado no servidor." },
        { status: 503 }
      );
    }

    const id = await adminTransferService.create(body);
    revalidateCatalogPages();
    return NextResponse.json(
      { id, message: "Transfer created successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating transfer:", error);
    return NextResponse.json(
      getCatalogWriteError(
        error,
        "Falha ao salvar o transfer no Firebase. Verifique a configuração do Firebase Admin no Vercel.",
      ),
      { status: 500 }
    );
  }
}
