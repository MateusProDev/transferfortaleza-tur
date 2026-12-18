import { requireAdminSession } from "@/lib/admin-api-auth";
import { NextRequest, NextResponse } from "next/server";
import { adminTourService } from "@/lib/admin-firestore-services";
import { getCachedTours, revalidateCatalogPages } from "@/lib/public-data-cache";
import { adminDb } from "@/lib/firebase-admin";
import { getTourCreateValidationError } from "@/lib/catalog-validation";
import { getCatalogWriteError } from "@/lib/catalog-api-errors";

// GET /api/tours - Get all tours
export async function GET(request: NextRequest) {
  try {
    const onlyActive =
      request.nextUrl.searchParams.get("active") === "true";
    const tours = await getCachedTours(onlyActive);
    return NextResponse.json(tours);
  } catch (error) {
    console.error("Error fetching tours:", error);
    return NextResponse.json(
      { error: "Failed to fetch tours" },
      { status: 500 }
    );
  }
}

// POST /api/tours - Create tour
export async function POST(request: NextRequest) {
  const authResult = await requireAdminSession(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await request.json();
    const validationError = getTourCreateValidationError(body);
    if (validationError) {
      return NextResponse.json(
        { error: validationError },
        { status: 400 }
      );
    }

    if (!adminDb) {
      console.error("Firebase Admin Firestore is not configured; refusing to create tour.");
      return NextResponse.json(
        { error: "Cadastro indisponível: o Firebase Admin não está configurado no servidor." },
        { status: 503 }
      );
    }

    const id = await adminTourService.create(body);
    revalidateCatalogPages();
    return NextResponse.json(
      { id, message: "Tour created successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating tour:", error);
    return NextResponse.json(
      getCatalogWriteError(
        error,
        "Falha ao salvar o passeio no Firebase. Verifique a configuração do Firebase Admin no Vercel.",
      ),
      { status: 500 }
    );
  }
}
